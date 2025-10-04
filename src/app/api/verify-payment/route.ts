import { NextRequest, NextResponse } from 'next/server';
import { Connection, PublicKey } from '@solana/web3.js';

// Initialize Solana connection
const connection = new Connection(
  process.env.SOLANA_RPC_URL || 'https://api.mainnet-beta.solana.com',
  'confirmed'
);

const RECIPIENT_ADDRESS = 'BuEJgsAn4dgtHorTzk1CusGVz5xjCyQp4Z4R1uK2WoXL';

export async function POST(request: NextRequest) {
  try {
    const { walletAddress, expectedAmount } = await request.json();

    if (!walletAddress || typeof expectedAmount !== 'number') {
      return NextResponse.json(
        { error: 'Invalid parameters' },
        { status: 400 }
      );
    }

    // Verify the payment by checking recent transactions
    const payment = await verifyPayment(walletAddress, expectedAmount);

    if (payment) {
      return NextResponse.json({
        success: true,
        payment: {
          signature: payment.signature,
          amount: payment.amount,
          bonusPoints: payment.bonusPoints,
          timestamp: payment.timestamp
        }
      });
    } else {
      return NextResponse.json({
        success: false,
        message: 'Payment not found or not confirmed yet'
      });
    }

  } catch (error) {
    console.error('Payment verification error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

async function verifyPayment(walletAddress: string, expectedAmount: number) {
  try {
    const recipientPubkey = new PublicKey(RECIPIENT_ADDRESS);
    
    // Get recent signatures (last 50 transactions)
    const signatures = await connection.getSignaturesForAddress(recipientPubkey, {
      limit: 50
    });

    // Check each signature for a payment from this wallet
    for (const sigInfo of signatures) {
      try {
        const transaction = await connection.getParsedTransaction(sigInfo.signature, {
          commitment: 'confirmed',
          maxSupportedTransactionVersion: 0
        });

        if (transaction && transaction.meta && !transaction.meta.err) {
          const { message } = transaction.transaction!;
          const accountKeys = message.accountKeys.map(key => key.pubkey.toString());

          // Check if this wallet sent money to our recipient
          const senderIndex = accountKeys.indexOf(walletAddress);
          const recipientIndex = accountKeys.indexOf(RECIPIENT_ADDRESS);

          if (senderIndex !== -1 && recipientIndex !== -1) {
            const preBalances = transaction.meta.preBalances;
            const postBalances = transaction.meta.postBalances;
            
            const balanceDiff = preBalances[recipientIndex] - postBalances[recipientIndex];
            const transferAmount = -balanceDiff / 1e9; // Convert to SOL (negative because recipient balance increased)

            // Check if amount matches (with small tolerance for fees and rounding)
            if (Math.abs(transferAmount - expectedAmount) < 0.001) {
              const bonusPoints = getBonusPointsForAmount(transferAmount);
              
              return {
                signature: sigInfo.signature,
                from: walletAddress,
                to: RECIPIENT_ADDRESS,
                amount: transferAmount,
                timestamp: transaction.blockTime || Date.now(),
                confirmed: true,
                bonusPoints
              };
            }
          }
        }
      } catch (error) {
        console.error(`Error checking transaction ${sigInfo.signature}:`, error);
      }
    }

    return null; // No matching payment found
  } catch (error) {
    console.error('Error verifying payment:', error);
    return null;
  }
}

function getBonusPointsForAmount(solAmount: number): number {
  // Calculate points based on package tiers
  if (solAmount >= 0.5) return 1200;
  if (solAmount >= 0.2) return 800;
  if (solAmount >= 0.1) return 500;
  if (solAmount >= 0.05) return 200;
  return 0;
}
