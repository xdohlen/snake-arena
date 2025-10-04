'use client';

import { useWallet } from '@solana/wallet-adapter-react';
import { WalletMultiButton } from '@solana/wallet-adapter-react-ui';
import { cn } from '@/lib/utils';

export default function Header() {
  const { connected } = useWallet();

  return (
    <header className="sticky top-0 z-50 bg-black/80 border-b border-[#00ff41]/30 backdrop-blur-sm neon-border">
      <div className="container mx-auto px-4 py-4">
        <div className="flex items-center justify-between">
          {/* Logo and Title */}
          <div className="flex items-center space-x-3">
            <div className="text-3xl neon-text">🐍</div>
            <div>
              <h1 className="text-2xl font-bold neon-text">Snake Arena</h1>
              <p className="text-sm text-[#00ff41]/70">Play-to-Earn on Solana</p>
            </div>
          </div>

          {/* Wallet Connection */}
          <div className="flex items-center space-x-4">
            {connected && (
              <div className="hidden sm:flex items-center space-x-2 text-sm text-[#00ff41]/80">
                <div className="w-2 h-2 bg-[#00ff41] rounded-full neon-glow animate-pulse"></div>
                <span>Connected</span>
              </div>
            )}
            
            <div className="flex items-center space-x-2">
              <WalletMultiButton 
                className={cn(
                  "!bg-gradient-to-r !from-[#00ff41] !to-[#00ffff]",
                  "hover:!from-[#33ff66] hover:!to-[#33ffff]",
                  "!text-black !font-bold !px-4 !py-2 !rounded-lg",
                  "!transition-all !duration-200 !transform hover:!scale-105",
                  "!shadow-lg hover:!shadow-xl neon-glow"
                )}
              />
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
