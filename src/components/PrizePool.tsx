'use client';

import { useState, useEffect } from 'react';
import { useLeaderboard } from '@/lib/useLeaderboard';
import { tournamentService } from '@/lib/tournamentService';

interface PrizePoolProps {
  playerCount?: number;
  isConnected?: boolean;
}

export default function PrizePool({ playerCount = 0, isConnected = false }: PrizePoolProps) {
  const { gameStats } = useLeaderboard();
  const [tournament, setTournament] = useState(tournamentService.getCurrentTournament());
  const [timeRemaining, setTimeRemaining] = useState(tournamentService.formatTimeRemaining());
  const [tournamentProgress, setTournamentProgress] = useState(tournamentService.getTournamentProgress());

  // Subscribe to tournament updates
  useEffect(() => {
    const unsubscribe = tournamentService.subscribe((newTournament) => {
      setTournament(newTournament);
    });

    return unsubscribe;
  }, []);

  // Update tournament timer
  useEffect(() => {
    const updateTimer = () => {
      setTimeRemaining(tournamentService.formatTimeRemaining());
      setTournamentProgress(tournamentService.getTournamentProgress());
    };

    const timer = setInterval(updateTimer, 1000);
    updateTimer(); // Initial call

    return () => clearInterval(timer);
  }, []);

  const formatTime = (value: number) => value.toString().padStart(2, '0');

  return (
    <div className="bg-black/40 border border-[#00ff41]/30 rounded-lg p-4 md:p-6 neon-border">
              <div className="text-center mb-4 md:mb-6">
                <h3 className="text-xl md:text-2xl font-bold text-[#00ff41] mb-2 neon-text">🏆 Tournament</h3>
                <div className="text-2xl md:text-3xl font-bold text-[#00ffff] mb-2 neon-text">
                  {timeRemaining}
                </div>
                <div className="text-sm text-[#00ff41]/80">
                  30-minute cycles • Winner takes all
                </div>
              </div>

      {/* Tournament Progress Bar */}
      <div className="mb-6">
        <div className="flex justify-between items-center mb-2">
          <span className="text-sm text-[#00ff41]/80">Tournament Progress</span>
          <span className="text-sm text-[#00ff41]/80">{Math.round(tournamentProgress)}%</span>
        </div>
        <div className="w-full bg-black/40 rounded-full h-3 border border-[#00ff41]/30">
          <div 
            className="bg-gradient-to-r from-[#00ff41] to-[#00ffff] h-full rounded-full transition-all duration-1000 neon-glow"
            style={{ width: `${tournamentProgress}%` }}
          />
        </div>
      </div>

      <div className="bg-black/60 border border-[#00ff41]/20 rounded-lg p-4 mb-4">
        <div className="text-center mb-2">
          <div className="text-sm text-[#00ff41]/80 mb-1">Tournament Ends In:</div>
          <div className="text-2xl font-mono text-[#00ff41] neon-text">
            {timeRemaining}
          </div>
          <div className="text-xs text-[#00ff41]/60 mt-1">
            Minutes : Seconds
          </div>
        </div>
      </div>

      <div className="space-y-3">
        <div className="flex justify-between items-center text-sm">
          <span className="text-[#00ff41]/80">Active Players:</span>
          <span className="text-[#00ff41] font-bold neon-text">{gameStats.activePlayers}</span>
        </div>
        
        <div className="flex justify-between items-center text-sm">
          <span className="text-[#00ff41]/80">Total Players:</span>
          <span className="text-[#00ff41] font-bold neon-text">{gameStats.totalPlayers.toLocaleString()}</span>
        </div>
        
        <div className="flex justify-between items-center text-sm">
          <span className="text-[#00ff41]/80">Games Played:</span>
          <span className="text-[#00ff41] font-bold neon-text">{gameStats.totalGamesPlayed.toLocaleString()}</span>
        </div>
        
        <div className="flex justify-between items-center text-sm">
          <span className="text-[#00ff41]/80">Your Status:</span>
          <span className={`font-bold ${isConnected ? 'text-[#00ff41] neon-text' : 'text-[#ff0066] neon-text'}`}>
            {isConnected ? '✅ Connected' : '❌ Not Connected'}
          </span>
        </div>

        {isConnected && (
          <div className="bg-[#00ff41]/10 border border-[#00ff41]/30 rounded-lg p-3 mt-4 neon-glow">
            <div className="text-center">
              <div className="text-[#00ff41] font-medium text-sm mb-1 neon-text">
                🎮 Ready to Compete!
              </div>
              <div className="text-xs text-[#00ff41]/70">
                Play Snake Arena to climb the leaderboard and win SOL prizes
              </div>
            </div>
          </div>
        )}
      </div>

      {!isConnected && (
        <div className="bg-[#ff0066]/10 border border-[#ff0066]/30 rounded-lg p-3 mt-4 neon-glow-blue">
          <div className="text-center">
            <div className="text-[#ff0066] font-medium text-sm mb-1 neon-text">
              ⚠️ Wallet Required
            </div>
                      <div className="text-xs text-[#00ff41]/70">
                        Connect your Solana wallet to compete for $SOLNAKE volume rewards
                      </div>
          </div>
        </div>
      )}
    </div>
  );
}
