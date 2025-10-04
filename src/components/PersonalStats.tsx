'use client';

import { useState, useEffect } from 'react';
import { useWalletContext } from '@/lib/walletContext';
import { useLeaderboard } from '@/lib/useLeaderboard';

interface PersonalStatsProps {
  className?: string;
}

export default function PersonalStats({ className }: PersonalStatsProps) {
  const { publicKey, isConnected } = useWalletContext();
  const { leaderboard } = useLeaderboard();
  const [userStats, setUserStats] = useState({
    rank: 0,
    totalGames: 0,
    totalScore: 0,
    bestScore: 0,
    totalRewards: 0,
    avgScore: 0,
    winRate: 0,
    streak: 0,
    lastPlayed: null as Date | null
  });

  // Find user in leaderboard and calculate stats
  useEffect(() => {
    if (!publicKey || !isConnected) {
      setUserStats({
        rank: 0,
        totalGames: 0,
        totalScore: 0,
        bestScore: 0,
        totalRewards: 0,
        avgScore: 0,
        winRate: 0,
        streak: 0,
        lastPlayed: null
      });
      return;
    }

    const userEntry = leaderboard.find(entry => entry.wallet === publicKey.toString());
    
    if (userEntry) {
      // Calculate additional stats (mock data for now)
      const totalGames = userEntry.gamesPlayed;
      const avgScore = totalGames > 0 ? Math.round(userEntry.score / totalGames) : 0;
      const winRate = Math.min(95, Math.max(5, 70 + Math.random() * 25)); // Mock win rate
      const streak = Math.floor(Math.random() * 10); // Mock streak
      
      setUserStats({
        rank: userEntry.rank,
        totalGames,
        totalScore: userEntry.score,
        bestScore: userEntry.score,
        totalRewards: userEntry.totalWinnings,
        avgScore,
        winRate: Math.round(winRate),
        streak,
        lastPlayed: new Date(userEntry.timestamp)
      });
    } else {
      // User not in leaderboard yet
      setUserStats({
        rank: 0,
        totalGames: 0,
        totalScore: 0,
        bestScore: 0,
        totalRewards: 0,
        avgScore: 0,
        winRate: 0,
        streak: 0,
        lastPlayed: null
      });
    }
  }, [publicKey, isConnected, leaderboard]);

  const formatLastPlayed = (date: Date | null): string => {
    if (!date) return 'Never';
    
    const now = new Date();
    const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000);
    
    if (diffInSeconds < 60) return 'Just now';
    if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)}m ago`;
    if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)}h ago`;
    return `${Math.floor(diffInSeconds / 86400)}d ago`;
  };

  const getRankDisplay = (rank: number): { text: string; color: string; emoji: string } => {
    if (rank === 0) return { text: 'Unranked', color: 'text-gray-400', emoji: '📊' };
    if (rank === 1) return { text: '1st Place', color: 'text-[#00ffff] neon-text', emoji: '🥇' };
    if (rank === 2) return { text: '2nd Place', color: 'text-[#00ff41] neon-text', emoji: '🥈' };
    if (rank === 3) return { text: '3rd Place', color: 'text-[#ff0066] neon-text', emoji: '🥉' };
    if (rank <= 10) return { text: `#${rank}`, color: 'text-yellow-400 neon-text', emoji: '🏆' };
    if (rank <= 50) return { text: `#${rank}`, color: 'text-orange-400', emoji: '🎖️' };
    return { text: `#${rank}`, color: 'text-[#00ff41]/80', emoji: '📈' };
  };

  const rankDisplay = getRankDisplay(userStats.rank);

  if (!isConnected || !publicKey) {
    return (
      <div className={`bg-black/40 border border-[#00ff41]/30 rounded-lg p-4 neon-border ${className}`}>
        <h3 className="text-lg font-bold text-[#00ff41] mb-3 neon-text">👤 Personal Stats</h3>
        <div className="text-center text-[#00ff41]/60">
          Connect your wallet to view personal statistics
        </div>
      </div>
    );
  }

  return (
    <div className={`bg-black/40 border border-[#00ff41]/30 rounded-lg p-4 neon-border ${className}`}>
      <h3 className="text-lg font-bold text-[#00ff41] mb-3 neon-text">👤 Personal Stats</h3>
      
      {/* Rank Display */}
      <div className="text-center mb-4">
        <div className="text-3xl mb-2">{rankDisplay.emoji}</div>
        <div className={`text-xl font-bold ${rankDisplay.color}`}>
          {rankDisplay.text}
        </div>
        {userStats.rank > 0 && (
          <div className="text-sm text-[#00ff41]/60">
            out of {leaderboard.length} players
          </div>
        )}
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 gap-3 mb-4">
        <div className="bg-black/20 rounded p-3 text-center">
          <div className="text-xs text-[#00ff41]/60">Best Score</div>
          <div className="text-[#00ff41] font-bold neon-text">{userStats.bestScore.toLocaleString()}</div>
        </div>
        
        <div className="bg-black/20 rounded p-3 text-center">
          <div className="text-xs text-[#00ff41]/60">Total Games</div>
          <div className="text-[#00ff41] font-bold">{userStats.totalGames}</div>
        </div>
        
        <div className="bg-black/20 rounded p-3 text-center">
          <div className="text-xs text-[#00ff41]/60">Avg Score</div>
          <div className="text-[#00ff41] font-bold">{userStats.avgScore}</div>
        </div>
        
        <div className="bg-black/20 rounded p-3 text-center">
          <div className="text-xs text-[#00ff41]/60">Win Rate</div>
          <div className="text-[#00ff41] font-bold">{userStats.winRate}%</div>
        </div>
      </div>

      {/* Rewards & Streak */}
      <div className="grid grid-cols-2 gap-3 mb-4">
        <div className="bg-black/20 rounded p-3 text-center">
          <div className="text-xs text-[#00ff41]/60">Total Rewards</div>
          <div className="text-[#00ffff] font-bold neon-text">
            {userStats.totalRewards.toFixed(4)} SOL
          </div>
        </div>
        
        <div className="bg-black/20 rounded p-3 text-center">
          <div className="text-xs text-[#00ff41]/60">Current Streak</div>
          <div className="text-[#ff0066] font-bold neon-text">{userStats.streak}</div>
        </div>
      </div>

      {/* Last Played */}
      <div className="border-t border-[#00ff41]/20 pt-3">
        <div className="flex justify-between items-center text-sm">
          <span className="text-[#00ff41]/60">Last Played:</span>
          <span className="text-[#00ff41] font-medium">
            {formatLastPlayed(userStats.lastPlayed)}
          </span>
        </div>
      </div>

      {/* Achievement Badges */}
      {userStats.rank > 0 && (
        <div className="mt-4 pt-3 border-t border-[#00ff41]/20">
          <div className="text-xs text-[#00ff41]/60 mb-2">Achievements:</div>
          <div className="flex flex-wrap gap-2">
            {userStats.rank <= 10 && (
              <span className="px-2 py-1 bg-[#00ffff]/20 text-[#00ffff] text-xs rounded neon-glow">
                🏆 Top 10
              </span>
            )}
            {userStats.totalGames >= 10 && (
              <span className="px-2 py-1 bg-[#00ff41]/20 text-[#00ff41] text-xs rounded neon-glow">
                🎮 Veteran
              </span>
            )}
            {userStats.bestScore >= 1000 && (
              <span className="px-2 py-1 bg-[#ff0066]/20 text-[#ff0066] text-xs rounded neon-glow">
                💯 High Scorer
              </span>
            )}
            {userStats.totalRewards >= 0.01 && (
              <span className="px-2 py-1 bg-yellow-400/20 text-yellow-400 text-xs rounded neon-glow">
                💰 Earner
              </span>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
