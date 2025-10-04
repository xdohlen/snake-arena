'use client';

import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { useWallet } from '@solana/wallet-adapter-react';
import { Connection, PublicKey } from '@solana/web3.js';

interface WalletContextType {
  // Wallet connection state
  isConnected: boolean;
  publicKey: PublicKey | null;
  connecting: boolean;
  
  // Balance information
  solBalance: number;
  tokenBalance: number;
  
  // Loading states
  balanceLoading: boolean;
  
  // Actions
  refreshBalance: () => Promise<void>;
}

const WalletContext = createContext<WalletContextType | undefined>(undefined);

export const useWalletContext = () => {
  const context = useContext(WalletContext);
  if (!context) {
    throw new Error('useWalletContext must be used within a WalletContextProvider');
  }
  return context;
};

interface WalletContextProviderProps {
  children: ReactNode;
}

export function WalletContextProvider({ children }: WalletContextProviderProps) {
  const { publicKey, connected, connecting } = useWallet();
  const [solBalance, setSolBalance] = useState(0);
  const [tokenBalance, setTokenBalance] = useState(0);
  const [balanceLoading, setBalanceLoading] = useState(false);

  // Mock token balance - in production, this would query the actual token
  const mockTokenBalance = 1000;

  const connection = new Connection('https://api.devnet.solana.com', 'confirmed');

  const refreshBalance = async () => {
    if (!publicKey) {
      setSolBalance(0);
      setTokenBalance(0);
      return;
    }

    setBalanceLoading(true);
    try {
      // Get SOL balance
      const balance = await connection.getBalance(publicKey);
      setSolBalance(balance / 1e9); // Convert lamports to SOL

      // Mock token balance - in production, this would query the token program
      setTokenBalance(mockTokenBalance);
    } catch (error) {
      console.error('Failed to fetch balance:', error);
    } finally {
      setBalanceLoading(false);
    }
  };

  useEffect(() => {
    if (connected && publicKey) {
      refreshBalance();
    } else {
      setSolBalance(0);
      setTokenBalance(0);
    }
  }, [connected, publicKey]);

  const value: WalletContextType = {
    isConnected: connected,
    publicKey,
    connecting,
    solBalance,
    tokenBalance,
    balanceLoading,
    refreshBalance,
  };

  return (
    <WalletContext.Provider value={value}>
      {children}
    </WalletContext.Provider>
  );
}
