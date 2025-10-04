'use client';

import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { useWalletContext } from './walletContext';

interface TokenContextType {
  // Token information
  tokenPrice: number;
  tokenSymbol: string;
  tokenName: string;
  
  // User's token balance
  tokenBalance: number;
  
  // Loading states
  priceLoading: boolean;
  transactionLoading: boolean;
  
  // Actions
  buyTokens: (amount: number) => Promise<boolean>;
  sellTokens: (amount: number) => Promise<boolean>;
  refreshTokenPrice: () => Promise<void>;
}

const TokenContext = createContext<TokenContextType | undefined>(undefined);

export const useTokenContext = () => {
  const context = useContext(TokenContext);
  if (!context) {
    throw new Error('useTokenContext must be used within a TokenContextProvider');
  }
  return context;
};

interface TokenContextProviderProps {
  children: ReactNode;
}

export function TokenContextProvider({ children }: TokenContextProviderProps) {
  const { publicKey, isConnected } = useWalletContext();
  
  // Token configuration
  const [tokenPrice, setTokenPrice] = useState(0.001); // Mock price in SOL
  const [tokenSymbol] = useState('SNAKE');
  const [tokenName] = useState('Snake Arena Token');
  const [tokenBalance, setTokenBalance] = useState(1000); // Mock balance
  
  const [priceLoading, setPriceLoading] = useState(false);
  const [transactionLoading, setTransactionLoading] = useState(false);

  // Mock price updates
  const refreshTokenPrice = async () => {
    setPriceLoading(true);
    
    // Simulate API call delay
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    // Mock price fluctuation
    const basePrice = 0.001;
    const variation = (Math.random() - 0.5) * 0.0002; // ±0.0001 SOL
    const newPrice = Math.max(0.0005, basePrice + variation);
    
    setTokenPrice(newPrice);
    setPriceLoading(false);
  };

  // Mock buy tokens function
  const buyTokens = async (solAmount: number): Promise<boolean> => {
    if (!isConnected || !publicKey) {
      throw new Error('Wallet not connected');
    }

    setTransactionLoading(true);
    
    try {
      // Simulate transaction delay
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      // Mock calculation: SOL amount / token price = tokens received
      const tokensReceived = Math.floor(solAmount / tokenPrice);
      
      // Update balance
      setTokenBalance(prev => prev + tokensReceived);
      
      setTransactionLoading(false);
      return true;
    } catch (error) {
      console.error('Buy transaction failed:', error);
      setTransactionLoading(false);
      return false;
    }
  };

  // Mock sell tokens function
  const sellTokens = async (tokenAmount: number): Promise<boolean> => {
    if (!isConnected || !publicKey) {
      throw new Error('Wallet not connected');
    }

    if (tokenAmount > tokenBalance) {
      throw new Error('Insufficient token balance');
    }

    setTransactionLoading(true);
    
    try {
      // Simulate transaction delay
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      // Mock calculation: tokens * token price = SOL received
      const solReceived = tokenAmount * tokenPrice;
      
      // Update balance
      setTokenBalance(prev => prev - tokenAmount);
      
      setTransactionLoading(false);
      return true;
    } catch (error) {
      console.error('Sell transaction failed:', error);
      setTransactionLoading(false);
      return false;
    }
  };

  // Initialize token price
  useEffect(() => {
    refreshTokenPrice();
    
    // Update price every 30 seconds
    const interval = setInterval(refreshTokenPrice, 30000);
    
    return () => clearInterval(interval);
  }, []);

  const value: TokenContextType = {
    tokenPrice,
    tokenSymbol,
    tokenName,
    tokenBalance,
    priceLoading,
    transactionLoading,
    buyTokens,
    sellTokens,
    refreshTokenPrice,
  };

  return (
    <TokenContext.Provider value={value}>
      {children}
    </TokenContext.Provider>
  );
}
