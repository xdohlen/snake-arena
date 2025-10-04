'use client';

import { useState } from 'react';
import { useTokenContext } from '@/lib/tokenContext';
import { useWalletContext } from '@/lib/walletContext';
import { cn } from '@/lib/utils';

export default function BuySellButtons() {
  const { 
    tokenPrice, 
    tokenBalance, 
    buyTokens, 
    sellTokens, 
    transactionLoading 
  } = useTokenContext();
  
  const { isConnected, solBalance } = useWalletContext();
  
  const [buyAmount, setBuyAmount] = useState('');
  const [sellAmount, setSellAmount] = useState('');
  const [error, setError] = useState('');

  const handleBuy = async () => {
    if (!isConnected) {
      setError('Please connect your wallet first');
      return;
    }

    const solAmount = parseFloat(buyAmount);
    if (isNaN(solAmount) || solAmount <= 0) {
      setError('Please enter a valid amount');
      return;
    }

    if (solAmount > solBalance) {
      setError('Insufficient SOL balance');
      return;
    }

    setError('');
    const success = await buyTokens(solAmount);
    
    if (success) {
      setBuyAmount('');
    } else {
      setError('Transaction failed');
    }
  };

  const handleSell = async () => {
    if (!isConnected) {
      setError('Please connect your wallet first');
      return;
    }

    const tokenAmount = parseInt(sellAmount);
    if (isNaN(tokenAmount) || tokenAmount <= 0) {
      setError('Please enter a valid amount');
      return;
    }

    if (tokenAmount > tokenBalance) {
      setError('Insufficient token balance');
      return;
    }

    setError('');
    const success = await sellTokens(tokenAmount);
    
    if (success) {
      setSellAmount('');
    } else {
      setError('Transaction failed');
    }
  };

  const buyTokensReceived = buyAmount ? Math.floor(parseFloat(buyAmount) / tokenPrice) : 0;
  const sellSolReceived = sellAmount ? (parseInt(sellAmount) * tokenPrice).toFixed(6) : '0';

  if (!isConnected) {
    return (
      <div className="bg-gray-800 rounded-lg p-4">
        <div className="text-center text-gray-400">
          Connect your wallet to trade tokens
        </div>
      </div>
    );
  }

  return (
    <div className="bg-gray-800 rounded-lg p-4 space-y-4">
      <h3 className="text-lg font-bold text-white mb-4">Trade SNAKE Tokens</h3>
      
      {error && (
        <div className="bg-red-900/20 border border-red-500/30 rounded-lg p-3">
          <div className="text-red-400 text-sm">{error}</div>
        </div>
      )}

      {/* Buy Section */}
      <div className="space-y-3">
        <div>
          <label className="block text-sm font-medium text-gray-300 mb-2">
            Buy SNAKE Tokens
          </label>
          <div className="flex gap-2">
            <input
              type="number"
              value={buyAmount}
              onChange={(e) => setBuyAmount(e.target.value)}
              placeholder="0.01"
              step="0.001"
              min="0"
              className="flex-1 px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white text-sm focus:outline-none focus:border-blue-500"
            />
            <span className="px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-gray-300 text-sm">
              SOL
            </span>
          </div>
          {buyAmount && (
            <div className="text-xs text-gray-400 mt-1">
              You'll receive: {buyTokensReceived.toLocaleString()} SNAKE tokens
            </div>
          )}
        </div>
        
        <button
          onClick={handleBuy}
          disabled={transactionLoading || !buyAmount}
          className={cn(
            "w-full px-4 py-2 rounded-lg font-medium transition-colors",
            transactionLoading || !buyAmount
              ? "bg-gray-600 text-gray-400 cursor-not-allowed"
              : "bg-green-600 hover:bg-green-700 text-white"
          )}
        >
          {transactionLoading ? 'Processing...' : 'Buy Tokens'}
        </button>
      </div>

      {/* Sell Section */}
      <div className="space-y-3 pt-4 border-t border-gray-700">
        <div>
          <label className="block text-sm font-medium text-gray-300 mb-2">
            Sell SNAKE Tokens
          </label>
          <div className="flex gap-2">
            <input
              type="number"
              value={sellAmount}
              onChange={(e) => setSellAmount(e.target.value)}
              placeholder="100"
              min="1"
              max={tokenBalance}
              className="flex-1 px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white text-sm focus:outline-none focus:border-blue-500"
            />
            <span className="px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-gray-300 text-sm">
              SNAKE
            </span>
          </div>
          {sellAmount && (
            <div className="text-xs text-gray-400 mt-1">
              You'll receive: {sellSolReceived} SOL
            </div>
          )}
        </div>
        
        <button
          onClick={handleSell}
          disabled={transactionLoading || !sellAmount}
          className={cn(
            "w-full px-4 py-2 rounded-lg font-medium transition-colors",
            transactionLoading || !sellAmount
              ? "bg-gray-600 text-gray-400 cursor-not-allowed"
              : "bg-red-600 hover:bg-red-700 text-white"
          )}
        >
          {transactionLoading ? 'Processing...' : 'Sell Tokens'}
        </button>
      </div>

      {/* Quick Actions */}
      <div className="pt-4 border-t border-gray-700">
        <div className="text-sm text-gray-400 mb-2">Quick Actions:</div>
        <div className="grid grid-cols-2 gap-2">
          <button
            onClick={() => setBuyAmount('0.01')}
            className="px-3 py-1 bg-gray-700 hover:bg-gray-600 text-gray-300 text-xs rounded transition-colors"
          >
            Buy 0.01 SOL
          </button>
          <button
            onClick={() => setSellAmount('100')}
            className="px-3 py-1 bg-gray-700 hover:bg-gray-600 text-gray-300 text-xs rounded transition-colors"
          >
            Sell 100 Tokens
          </button>
        </div>
      </div>
    </div>
  );
}
