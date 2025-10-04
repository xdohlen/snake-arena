'use client';

import { useState, useEffect } from 'react';
import { tournamentService, TournamentWinner } from '@/lib/tournamentService';
import { formatWalletAddress } from '@/lib/utils';

interface TournamentWinnerModalProps {
  isOpen: boolean;
  onClose: () => void;
  winner: TournamentWinner;
}

export default function TournamentWinnerModal({ isOpen, onClose, winner }: TournamentWinnerModalProps) {
  const [showConfetti, setShowConfetti] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setShowConfetti(true);
      
      // Auto-close after 10 seconds
      const timer = setTimeout(() => {
        onClose();
      }, 10000);

      return () => clearTimeout(timer);
    }
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      {/* Confetti Animation */}
      {showConfetti && (
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          {[...Array(50)].map((_, i) => (
            <div
              key={i}
              className="absolute animate-bounce"
              style={{
                left: `${Math.random() * 100}%`,
                animationDelay: `${Math.random() * 3}s`,
                animationDuration: `${3 + Math.random() * 2}s`,
              }}
            >
              <div
                className="w-2 h-2 rounded-full"
                style={{
                  backgroundColor: ['#00ff41', '#00ffff', '#ff0066', '#ffff00'][Math.floor(Math.random() * 4)],
                  boxShadow: '0 0 10px currentColor',
                }}
              />
            </div>
          ))}
        </div>
      )}

      <div className="bg-black/90 border-4 border-[#00ff41] rounded-2xl p-8 max-w-md w-full text-center neon-glow relative overflow-hidden">
        {/* Background Effect */}
        <div className="absolute inset-0 bg-gradient-to-br from-[#00ff41]/10 to-[#00ffff]/10 animate-pulse" />
        
        <div className="relative z-10">
          {/* Trophy Icon */}
          <div className="text-6xl mb-4 animate-bounce">
            🏆
          </div>
          
          {/* Winner Announcement */}
          <h2 className="text-2xl md:text-3xl font-bold text-[#00ff41] mb-4 neon-text">
            TOURNAMENT WINNER!
          </h2>
          
          {/* Wallet Address */}
          <div className="mb-4">
            <div className="text-sm text-[#00ff41]/80 mb-1">Winner Wallet Address:</div>
            <div className="bg-black/40 border border-[#00ff41]/30 rounded-lg p-3 font-mono text-sm break-all neon-border">
              {winner.wallet}
            </div>
            <div className="flex gap-2 mt-2">
              <button
                onClick={() => {
                  navigator.clipboard.writeText(winner.wallet);
                  alert('Wallet address copied to clipboard!');
                }}
                className="px-3 py-1 bg-[#00ff41]/20 hover:bg-[#00ff41]/30 border border-[#00ff41]/30 rounded text-xs text-[#00ff41] hover:text-[#00ff41] transition-colors"
              >
                📋 Copy Address
              </button>
              <button
                onClick={() => {
                  const winnerData = `Tournament Winner - ${new Date(winner.timestamp).toLocaleString()}\nWallet: ${winner.wallet}\nScore: ${winner.score}\nTournament ID: ${winner.tournamentId}\n\n`;
                  const blob = new Blob([winnerData], { type: 'text/plain' });
                  const url = URL.createObjectURL(blob);
                  const a = document.createElement('a');
                  a.href = url;
                  a.download = `tournament-winner-${winner.tournamentId}.txt`;
                  document.body.appendChild(a);
                  a.click();
                  document.body.removeChild(a);
                  URL.revokeObjectURL(url);
                }}
                className="px-3 py-1 bg-[#00ffff]/20 hover:bg-[#00ffff]/30 border border-[#00ffff]/30 rounded text-xs text-[#00ffff] hover:text-[#00ffff] transition-colors"
              >
                📄 Download TXT
              </button>
            </div>
          </div>
          
          {/* Score */}
          <div className="mb-6">
            <div className="text-sm text-[#00ff41]/80 mb-1">Highest Score:</div>
            <div className="text-3xl font-bold text-[#00ffff] neon-text">
              {winner.score.toLocaleString()} points
            </div>
          </div>
          
          {/* Prize Info */}
          <div className="bg-[#00ff41]/10 border border-[#00ff41]/30 rounded-lg p-4 mb-6 neon-border">
            <div className="text-sm text-[#00ff41]/80 mb-1">Prize:</div>
            <div className="text-lg font-bold text-[#00ff41] neon-text">
              Creator Rewards Pool
            </div>
            <div className="text-xs text-[#00ff41]/60 mt-1">
              Paid manually from token volume
            </div>
          </div>
          
          {/* Tournament Info */}
          <div className="text-xs text-[#00ff41]/60 mb-6">
            Tournament #{winner.tournamentId.split('_')[1]}
            <br />
            {new Date(winner.timestamp).toLocaleString()}
          </div>
          
          {/* Close Button */}
          <button
            onClick={onClose}
            className="px-6 py-3 bg-gradient-to-r from-[#00ff41] to-[#00ffff] hover:from-[#33ff66] hover:to-[#33ffff] text-black font-bold rounded-lg transition-all duration-200 transform hover:scale-105 neon-glow"
          >
            Continue Playing
          </button>
          
          {/* Auto-close notice */}
          <div className="text-xs text-[#00ff41]/40 mt-3">
            Auto-closes in 10 seconds
          </div>
        </div>
      </div>
    </div>
  );
}
