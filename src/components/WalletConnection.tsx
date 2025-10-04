'use client';

import { WalletMultiButton } from '@solana/wallet-adapter-react-ui';
import { useWalletContext } from '@/lib/walletContext';
import { formatWalletAddress, formatSOL } from '@/lib/utils';
import { cn } from '@/lib/utils';

export default function WalletConnection() {
  const { 
    isConnected, 
    publicKey, 
    connecting, 
    solBalance, 
    tokenBalance, 
    balanceLoading 
  } = useWalletContext();

  return (
    <div className="flex flex-col items-center gap-4 p-4 bg-gray-800 rounded-lg">
      <div className="flex items-center gap-4">
        <WalletMultiButton 
          className={cn(
            "!bg-gradient-to-r !from-purple-600 !to-blue-600",
            "hover:!from-purple-700 hover:!to-blue-700",
            "!text-white !font-medium !px-4 !py-2 !rounded-lg",
            "!transition-all !duration-200 !transform hover:!scale-105",
            "!shadow-lg hover:!shadow-xl"
          )}
        />
        {connecting && (
          <div className="text-sm text-gray-400 flex items-center gap-2">
            <div className="w-3 h-3 border-2 border-gray-400 border-t-transparent rounded-full animate-spin"></div>
            Connecting...
          </div>
        )}
      </div>
      
      {isConnected && publicKey && (
        <div className="text-center space-y-2 w-full">
          <div className="text-sm text-gray-300">
            {formatWalletAddress(publicKey.toString())}
          </div>
          
          <div className="grid grid-cols-2 gap-4 text-xs">
            <div className="bg-gray-700 rounded p-2">
              <div className="text-gray-400">SOL Balance</div>
              <div className="text-green-400 font-medium">
                {balanceLoading ? '...' : formatSOL(solBalance)}
              </div>
            </div>
            <div className="bg-gray-700 rounded p-2">
              <div className="text-gray-400">SNAKE Tokens</div>
              <div className="text-yellow-400 font-medium">
                {balanceLoading ? '...' : tokenBalance.toLocaleString()}
              </div>
            </div>
          </div>
        </div>
      )}
      
      {!isConnected && (
        <div className="text-sm text-gray-400 text-center max-w-xs">
          Connect your wallet to participate in Snake Arena and compete for crypto prizes!
        </div>
      )}
    </div>
  );
}
