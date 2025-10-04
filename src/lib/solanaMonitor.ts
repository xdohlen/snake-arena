'use client';

import { Connection, PublicKey, ParsedTransactionWithMeta, PartiallyDecodedInstruction } from '@solana/web3.js';
import { PaymentService, PAYMENT_PACKAGES } from './paymentService';

export interface PaymentTransaction {
  signature: string;
  from: string;
  to: string;
  amount: number;
  timestamp: number;
  confirmed: boolean;
  bonusPoints: number;
}

export class SolanaPaymentMonitor {
  private connection: Connection;
  private recipientAddress = 'BuEJgsAn4dgtHorTzk1CusGVz5xjCyQp4Z4R1uK2WoXL';
  private paymentService: PaymentService;
  private monitoredWallets: Set<string> = new Set();
  private paymentCallbacks: Map<string, (payment: PaymentTransaction) => void> = new Map();
  private checkInterval: NodeJS.Timeout | null = null;
  private lastCheckedSignatures: Set<string> = new Set();

  constructor(connection: Connection) {
    this.connection = connection;
    this.paymentService = new PaymentService(connection);
    this.startMonitoring();
  }

  startMonitoring() {
    // Check for new payments every 10 seconds
    this.checkInterval = setInterval(() => {
      this.checkRecentTransactions();
    }, 10000);
  }

  stopMonitoring() {
    if (this.checkInterval) {
      clearInterval(this.checkInterval);
      this.checkInterval = null;
    }
  }

  addWalletMonitor(walletAddress: string, callback: (payment: PaymentTransaction) => void) {
    this.monitoredWallets.add(walletAddress);
    this.paymentCallbacks.set(walletAddress, callback);
    console.log(`Added payment monitoring for wallet: ${walletAddress}`);
  }

  removeWalletMonitor(walletAddress: string) {
    this.monitoredWallets.delete(walletAddress);
    this.paymentCallbacks.delete(walletAddress);
    console.log(`Removed payment monitoring for wallet: ${walletAddress}`);
  }

  private async checkRecentTransactions() {
    try {
      // Get recent transactions for the recipient address
      const recipientPubkey = new PublicKey(this.recipientAddress);
      
      // Get signatures for the last 50 transactions
      const signatures = await this.connection.getSignaturesForAddress(recipientPubkey, {
        limit: 50
      });

      // Filter out already processed signatures
      const newSignatures = signatures.filter(sig => !this.lastCheckedSignatures.has(sig.signature));
      
      if (newSignatures.length === 0) return;

      // Update last checked signatures
      newSignatures.forEach(sig => this.lastCheckedSignatures.add(sig.signature));

      // Process each new transaction
      for (const sigInfo of newSignatures) {
        try {
          const transaction = await this.connection.getParsedTransaction(sigInfo.signature, {
            commitment: 'confirmed',
            maxSupportedTransactionVersion: 0
          });

          if (transaction && transaction.meta && !transaction.meta.err) {
            await this.processTransaction(transaction, sigInfo.signature);
          }
        } catch (error) {
          console.error(`Error processing transaction ${sigInfo.signature}:`, error);
        }
      }

      // Keep only last 100 signatures to prevent memory issues
      if (this.lastCheckedSignatures.size > 100) {
        const signaturesArray = Array.from(this.lastCheckedSignatures);
        this.lastCheckedSignatures.clear();
        signaturesArray.slice(-50).forEach(sig => this.lastCheckedSignatures.add(sig));
      }

    } catch (error) {
      console.error('Error checking recent transactions:', error);
    }
  }

  private async processTransaction(transaction: ParsedTransactionWithMeta, signature: string) {
    if (!transaction.meta || !transaction.transaction) return;

    const { message } = transaction.transaction;
    const accountKeys = message.accountKeys.map(key => key.pubkey.toString());

    // Check if this is a transfer to our recipient address
    const recipientIndex = accountKeys.indexOf(this.recipientAddress);
    if (recipientIndex === -1) return;

    // Find the sender (account that decreased in balance)
    const preBalances = transaction.meta.preBalances;
    const postBalances = transaction.meta.postBalances;
    
    let senderAddress = '';
    let transferAmount = 0;

    for (let i = 0; i < accountKeys.length; i++) {
      if (i === recipientIndex) continue; // Skip recipient
      
      const balanceDiff = preBalances[i] - postBalances[i];
      if (balanceDiff > 0) {
        senderAddress = accountKeys[i];
        transferAmount = balanceDiff / 1e9; // Convert lamports to SOL
        break;
      }
    }

    if (!senderAddress || transferAmount <= 0) return;

    // Check if this matches any of our monitored wallets
    const monitoredWallet = Array.from(this.monitoredWallets).find(wallet => 
      wallet === senderAddress
    );

    if (!monitoredWallet) return;

    // Calculate bonus points for this amount
    const bonusPoints = this.paymentService.getBonusPointsForAmount(transferAmount);
    
    if (bonusPoints > 0) {
      const paymentTransaction: PaymentTransaction = {
        signature,
        from: senderAddress,
        to: this.recipientAddress,
        amount: transferAmount,
        timestamp: transaction.blockTime || Date.now(),
        confirmed: true,
        bonusPoints
      };

      console.log('Payment detected:', paymentTransaction);

      // Notify the callback
      const callback = this.paymentCallbacks.get(monitoredWallet);
      if (callback) {
        callback(paymentTransaction);
      }
    }
  }

  // Manual verification method (as backup)
  async verifyPayment(walletAddress: string, expectedAmount: number): Promise<PaymentTransaction | null> {
    try {
      const recipientPubkey = new PublicKey(this.recipientAddress);
      
      // Get recent signatures (last 100)
      const signatures = await this.connection.getSignaturesForAddress(recipientPubkey, {
        limit: 100
      });

      // Check each signature for a payment from this wallet
      for (const sigInfo of signatures) {
        try {
          const transaction = await this.connection.getParsedTransaction(sigInfo.signature, {
            commitment: 'confirmed',
            maxSupportedTransactionVersion: 0
          });

          if (transaction && transaction.meta && !transaction.meta.err) {
            const { message } = transaction.transaction!;
            const accountKeys = message.accountKeys.map(key => key.pubkey.toString());

            // Check if this wallet sent money to our recipient
            const senderIndex = accountKeys.indexOf(walletAddress);
            const recipientIndex = accountKeys.indexOf(this.recipientAddress);

            if (senderIndex !== -1 && recipientIndex !== -1) {
              const preBalances = transaction.meta.preBalances;
              const postBalances = transaction.meta.postBalances;
              
              const balanceDiff = preBalances[recipientIndex] - postBalances[recipientIndex];
              const transferAmount = -balanceDiff / 1e9; // Convert to SOL (negative because recipient balance increased)

              // Check if amount matches (with small tolerance for fees)
              if (Math.abs(transferAmount - expectedAmount) < 0.001) {
                const bonusPoints = this.paymentService.getBonusPointsForAmount(transferAmount);
                
                return {
                  signature: sigInfo.signature,
                  from: walletAddress,
                  to: this.recipientAddress,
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

  // Get payment history for a wallet
  async getPaymentHistory(walletAddress: string, limit: number = 10): Promise<PaymentTransaction[]> {
    try {
      const recipientPubkey = new PublicKey(this.recipientAddress);
      const signatures = await this.connection.getSignaturesForAddress(recipientPubkey, {
        limit: 200 // Check more transactions to find payments from this wallet
      });

      const payments: PaymentTransaction[] = [];

      for (const sigInfo of signatures) {
        try {
          const transaction = await this.connection.getParsedTransaction(sigInfo.signature, {
            commitment: 'confirmed',
            maxSupportedTransactionVersion: 0
          });

          if (transaction && transaction.meta && !transaction.meta.err) {
            const { message } = transaction.transaction!;
            const accountKeys = message.accountKeys.map(key => key.pubkey.toString());

            const senderIndex = accountKeys.indexOf(walletAddress);
            const recipientIndex = accountKeys.indexOf(this.recipientAddress);

            if (senderIndex !== -1 && recipientIndex !== -1) {
              const preBalances = transaction.meta.preBalances;
              const postBalances = transaction.meta.postBalances;
              
              const balanceDiff = preBalances[recipientIndex] - postBalances[recipientIndex];
              const transferAmount = -balanceDiff / 1e9;

              if (transferAmount > 0) {
                const bonusPoints = this.paymentService.getBonusPointsForAmount(transferAmount);
                
                payments.push({
                  signature: sigInfo.signature,
                  from: walletAddress,
                  to: this.recipientAddress,
                  amount: transferAmount,
                  timestamp: transaction.blockTime || Date.now(),
                  confirmed: true,
                  bonusPoints
                });
              }
            }
          }
        } catch (error) {
          console.error(`Error processing transaction ${sigInfo.signature}:`, error);
        }
      }

      // Sort by timestamp (newest first) and limit results
      return payments
        .sort((a, b) => b.timestamp - a.timestamp)
        .slice(0, limit);

    } catch (error) {
      console.error('Error getting payment history:', error);
      return [];
    }
  }
}

// Singleton instance
let solanaMonitor: SolanaPaymentMonitor | null = null;

export const getSolanaMonitor = (connection: Connection): SolanaPaymentMonitor => {
  if (!solanaMonitor) {
    solanaMonitor = new SolanaPaymentMonitor(connection);
  }
  return solanaMonitor;
};
