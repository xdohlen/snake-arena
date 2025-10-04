'use client';

import { useWalletContext } from '@/lib/walletContext';
import { formatSOL } from '@/lib/utils';

interface WalletBalanceProps {
  showTokenBalance?: boolean;
  className?: string;
}

export default function WalletBalance({ showTokenBalance = true, className = '' }: WalletBalanceProps) {
  const { 
    isConnected, 
    solBalance, 
    tokenBalance, 
    balanceLoading 
  } = useWalletContext();

  if (!isConnected) {
    return (
      <div className={`text-sm text-gray-400 ${className}`}>
        Connect wallet to view balance
      </div>
    );
  }

  return (
    <div className={`space-y-2 ${className}`}>
      <div className="flex items-center justify-between">
        <span className="text-sm text-gray-300">SOL Balance:</span>
        <span className="text-sm font-medium text-green-400">
          {balanceLoading ? 'Loading...' : formatSOL(solBalance)}
        </span>
      </div>
      
      {showTokenBalance && (
        <div className="flex items-center justify-between">
          <span className="text-sm text-gray-300">SNAKE Tokens:</span>
          <span className="text-sm font-medium text-yellow-400">
            {balanceLoading ? 'Loading...' : tokenBalance.toLocaleString()}
          </span>
        </div>
      )}
    </div>
  );
}
