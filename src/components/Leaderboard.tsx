'use client';

import { useLeaderboard } from '@/lib/useLeaderboard';
import { formatWalletAddress, formatWalletAddressFull } from '@/lib/utils';

interface LeaderboardProps {
  currentScore?: number;
  isGameActive?: boolean;
  currentWallet?: string;
}

export default function Leaderboard({ currentScore, isGameActive, currentWallet }: LeaderboardProps) {
  const { leaderboard, loading } = useLeaderboard();
  

  const formatTimestamp = (timestamp: number) => {
    const now = Date.now();
    const diff = now - timestamp;
    const hours = Math.floor(diff / 3600000);
    const minutes = Math.floor((diff % 3600000) / 60000);
    
    if (hours > 0) {
      return `${hours}h ${minutes}m ago`;
    } else {
      return `${minutes}m ago`;
    }
  };

  const isCurrentPlayer = (wallet: string) => {
    return currentWallet && wallet === currentWallet;
  };

  const getRankIcon = (rank: number) => {
    switch (rank) {
      case 1: return '🥇';
      case 2: return '🥈';
      case 3: return '🥉';
      default: return `#${rank}`;
    }
  };

  const getRankColor = (rank: number) => {
    switch (rank) {
      case 1: return 'text-[#00ffff] neon-text';
      case 2: return 'text-[#00ff41] neon-text';
      case 3: return 'text-[#ff0066] neon-text';
      default: return 'text-[#00ff41]/80';
    }
  };

  if (loading) {
    return (
      <div className="bg-black/40 border border-[#00ff41]/30 rounded-lg p-6 neon-border">
        <h3 className="text-xl font-bold text-[#00ff41] mb-4 neon-text">🏆 Leaderboard</h3>
        <div className="space-y-3">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="animate-pulse flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-6 h-6 bg-[#00ff41]/20 rounded"></div>
                <div className="w-20 h-4 bg-[#00ff41]/20 rounded"></div>
              </div>
              <div className="w-16 h-4 bg-[#00ff41]/20 rounded"></div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="bg-black/40 border border-[#00ff41]/30 rounded-lg p-4 md:p-6 neon-border">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg md:text-xl font-bold text-[#00ff41] neon-text">🏆 Leaderboard</h3>
        {currentScore !== undefined && isGameActive && (
          <div className="text-sm text-[#00ff41] font-medium neon-text">
            Your Score: {currentScore}
          </div>
        )}
      </div>
      
      <div className="space-y-2 md:space-y-3 max-h-80 md:max-h-96 overflow-y-auto">
        {leaderboard.length === 0 ? (
          <div className="text-center py-8">
            <div className="text-gray-400 mb-2">🏆</div>
            <p className="text-gray-400 text-sm">No players yet</p>
            <p className="text-gray-500 text-xs mt-1">
              Be the first to play and claim the top spot!
            </p>
          </div>
        ) : (
          leaderboard.map((entry) => (
          <div 
            key={entry.id} 
            className={`flex items-center justify-between p-3 rounded-lg transition-colors ${
              currentScore !== undefined && 
              isGameActive && 
              entry.score < currentScore 
                ? 'bg-[#00ff41]/10 border border-[#00ff41]/30 neon-glow' 
                : 'bg-black/20 hover:bg-[#00ff41]/5 border border-transparent hover:border-[#00ff41]/20'
            }`}
          >
            <div className="flex items-center gap-3">
              <span className={`text-lg font-bold ${getRankColor(entry.rank)}`}>
                {getRankIcon(entry.rank)}
              </span>
              <div>
                <div className={`font-medium ${isCurrentPlayer(entry.wallet) ? 'text-[#00ffff] neon-text' : 'text-[#00ff41]'}`}>
                  {isCurrentPlayer(entry.wallet) ? 'You' : formatWalletAddressFull(entry.wallet)}
                </div>
                <div className="text-xs text-[#00ff41]/60">{formatTimestamp(entry.timestamp)}</div>
              </div>
            </div>
            <div className="text-right">
              <div className="text-[#00ff41] font-bold neon-text">{entry.score}</div>
              <div className="text-xs text-[#00ff41]/60">points</div>
            </div>
          </div>
          ))
        )}
      </div>
      
              <div className="mt-4 pt-4 border-t border-[#00ff41]/20">
                <div className="text-sm text-[#00ff41]/70 text-center">
                  🐍 Win $SOLNAKE volume rewards! Top 3 players every 30 minutes.
                </div>
              </div>
    </div>
  );
}
