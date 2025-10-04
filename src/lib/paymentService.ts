'use client';

import { Connection, PublicKey, Transaction, SystemProgram, LAMPORTS_PER_SOL, TransactionInstruction } from '@solana/web3.js';
import { useWallet } from '@solana/wallet-adapter-react';

export interface PaymentOptions {
  amount: number; // SOL amount
  recipient: string; // Wallet address
  memo?: string; // Optional memo
}

export interface BonusPointsPurchase {
  id: string;
  amount: number; // SOL amount
  bonusPoints: number;
  timestamp: number;
  transactionId?: string;
}

export class PaymentService {
  private connection: Connection;
  private recipientAddress = 'BuEJgsAn4dgtHorTzk1CusGVz5xjCyQp4Z4R1uK2WoXL'; // Your specified address
  private useTestMode = true; // Set to true for testing - sends to your own wallet

  constructor(connection: Connection) {
    this.connection = connection;
  }

  async createPaymentTransaction(
    publicKey: PublicKey,
    amount: number,
    memo?: string
  ): Promise<Transaction> {
    const transaction = new Transaction();
    
    // For testing, send to own wallet. For production, send to recipient
    const recipientAddress = this.useTestMode ? publicKey : new PublicKey(this.recipientAddress);
    
    console.log('Payment recipient:', this.useTestMode ? 'Own wallet (TEST MODE)' : this.recipientAddress);
    
    // Add transfer instruction
    const transferInstruction = SystemProgram.transfer({
      fromPubkey: publicKey,
      toPubkey: recipientAddress,
      lamports: amount * LAMPORTS_PER_SOL,
    });
    
    transaction.add(transferInstruction);
    
    // Skip memo for now to avoid issues
    // TODO: Add memo back when transaction is working
    
    // Get recent blockhash with commitment
    const { blockhash } = await this.connection.getLatestBlockhash('finalized');
    transaction.recentBlockhash = blockhash;
    transaction.feePayer = publicKey;
    
    return transaction;
  }

  async estimateTransactionFee(transaction: Transaction): Promise<number> {
    try {
      const fee = await this.connection.getFeeForMessage(transaction.compileMessage());
      return fee.value || 5000; // Default fee if estimation fails
    } catch (error) {
      console.error('Error estimating transaction fee:', error);
      return 5000; // Default fee
    }
  }

  getBonusPointsForAmount(solAmount: number): number {
    // Calculate points based on package tiers
    if (solAmount >= 0.5) return 1200;
    if (solAmount >= 0.2) return 800;
    if (solAmount >= 0.1) return 500;
    if (solAmount >= 0.05) return 200;
    return 0;
  }

  getBonusPointPrice(): number {
    // 0.05 SOL = 200 bonus points (cheapest rate)
    return 0.05 / 200;
  }

  getMinimumPurchase(): number {
    return 0.05; // Minimum 0.05 SOL purchase (200 points)
  }

  getMaximumPurchase(): number {
    return 0.5; // Maximum 0.5 SOL purchase (1200 points)
  }

  validateAmount(amount: number): { valid: boolean; error?: string } {
    if (amount < this.getMinimumPurchase()) {
      return { valid: false, error: `Minimum purchase is ${this.getMinimumPurchase()} SOL` };
    }
    
    if (amount > this.getMaximumPurchase()) {
      return { valid: false, error: `Maximum purchase is ${this.getMaximumPurchase()} SOL` };
    }
    
    return { valid: true };
  }
}

// Payment packages for quick purchase
export const PAYMENT_PACKAGES = [
  { sol: 0.05, points: 200, label: '200 Bonus Points' },
  { sol: 0.1, points: 500, label: '500 Bonus Points' },
  { sol: 0.2, points: 800, label: '800 Bonus Points' },
  { sol: 0.5, points: 1200, label: '1200 Bonus Points' },
];

// Mock payment history (in a real app, this would be stored on-chain or in a database)
export const mockPaymentHistory: BonusPointsPurchase[] = [
  // This would be populated from actual transactions
];
