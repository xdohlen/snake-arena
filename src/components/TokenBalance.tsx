'use client';

import { useTokenContext } from '@/lib/tokenContext';

interface TokenBalanceProps {
  className?: string;
}

export default function TokenBalance({ className = '' }: TokenBalanceProps) {
  const { 
    tokenBalance, 
    tokenSymbol, 
    tokenName, 
    tokenPrice,
    priceLoading 
  } = useTokenContext();

  return (
    <div className={`space-y-2 ${className}`}>
      <div className="flex items-center justify-between">
        <span className="text-sm text-gray-300">{tokenName}:</span>
        <span className="text-sm font-medium text-yellow-400">
          {tokenBalance.toLocaleString()} {tokenSymbol}
        </span>
      </div>
      
      <div className="flex items-center justify-between">
        <span className="text-xs text-gray-400">Price:</span>
        <span className="text-xs font-medium text-blue-400">
          {priceLoading ? 'Loading...' : `${tokenPrice.toFixed(6)} SOL`}
        </span>
      </div>
      
      <div className="flex items-center justify-between">
        <span className="text-xs text-gray-400">Value:</span>
        <span className="text-xs font-medium text-green-400">
          {(tokenBalance * tokenPrice).toFixed(4)} SOL
        </span>
      </div>
    </div>
  );
}
