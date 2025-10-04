'use client';

import { useState, useEffect } from 'react';
import { leaderboardService, LeaderboardEntry, GameStats } from './leaderboardService';

export interface UseLeaderboardReturn {
  leaderboard: LeaderboardEntry[];
  gameStats: GameStats;
  loading: boolean;
  submitScore: (wallet: string, score: number) => void;
}

export function useLeaderboard(): UseLeaderboardReturn {
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [gameStats, setGameStats] = useState<GameStats>({
    totalPlayers: 0,
    activePlayers: 0,
    totalGamesPlayed: 0,
    totalPrizePool: 0,
    lastUpdated: Date.now()
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = leaderboardService.subscribe((data) => {
      console.log('useLeaderboard: Received leaderboard update:', data.leaderboard.map(e => ({ wallet: e.wallet, score: e.score })));
      setLeaderboard(data.leaderboard);
      setGameStats(data.stats);
      setLoading(false);
    });

    return unsubscribe;
  }, []);

  const submitScore = (wallet: string, score: number) => {
    leaderboardService.submitScore(wallet, score);
  };

  return {
    leaderboard,
    gameStats,
    loading,
    submitScore
  };
}
