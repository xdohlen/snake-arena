'use client';

export interface LeaderboardEntry {
  id: string;
  wallet: string;
  score: number;
  timestamp: number;
  rank: number;
  gamesPlayed: number;
  totalWinnings: number;
}

export interface GameStats {
  totalPlayers: number;
  activePlayers: number;
  totalGamesPlayed: number;
  totalPrizePool: number;
  lastUpdated: number;
}

class LeaderboardService {
  private static instance: LeaderboardService;
  private leaderboard: LeaderboardEntry[] = [];
  private gameStats: GameStats = {
    totalPlayers: 0,
    activePlayers: 0,
    totalGamesPlayed: 0,
    totalPrizePool: 0.5,
    lastUpdated: Date.now()
  };
  private subscribers: ((data: { leaderboard: LeaderboardEntry[], stats: GameStats }) => void)[] = [];

  static getInstance(): LeaderboardService {
    if (!LeaderboardService.instance) {
      LeaderboardService.instance = new LeaderboardService();
    }
    return LeaderboardService.instance;
  }

  constructor() {
    this.initializeData();
    this.startRealTimeUpdates();
  }

  private initializeData() {
    // Load leaderboard from localStorage if available
    try {
      if (typeof window !== 'undefined') {
        const savedLeaderboard = localStorage.getItem('snake_arena_leaderboard');
        if (savedLeaderboard) {
          this.leaderboard = JSON.parse(savedLeaderboard);
        } else {
          this.leaderboard = [];
        }
      } else {
        this.leaderboard = [];
      }
    } catch (error) {
      console.error('Error loading leaderboard from localStorage:', error);
      this.leaderboard = [];
    }

    this.gameStats = {
      totalPlayers: this.leaderboard.length,
      activePlayers: 0,
      totalGamesPlayed: 0,
      totalPrizePool: 0.5,
      lastUpdated: Date.now()
    };
  }

  private startRealTimeUpdates() {
    // Simulate real-time updates every 8-20 seconds (less frequent)
    setInterval(() => {
      this.updateLeaderboard();
      this.updateGameStats();
      this.notifySubscribers();
    }, Math.random() * 12000 + 8000);
  }

  private updateLeaderboard() {
    // Only update ranks, don't generate fake players or scores
    this.leaderboard.sort((a, b) => b.score - a.score);
    this.leaderboard = this.leaderboard.map((entry, index) => ({
      ...entry,
      rank: index + 1
    }));

    // Don't declare winner during gameplay - only at tournament end
    // The tournament service handles winner declaration when timer reaches 00:00
  }

  private updateGameStats() {
    // Update stats based on actual leaderboard data
    this.gameStats.totalPlayers = this.leaderboard.length;
    
    // Update prize pool (gradual increase based on activity)
    if (Math.random() < 0.1) { // Very rare prize pool increases
      this.gameStats.totalPrizePool += Math.random() * 0.0001; // Tiny increments
    }
    
    this.gameStats.lastUpdated = Date.now();
  }


  public subscribe(callback: (data: { leaderboard: LeaderboardEntry[], stats: GameStats }) => void) {
    this.subscribers.push(callback);
    
    // Send initial data
    callback({
      leaderboard: this.leaderboard,
      stats: this.gameStats
    });

    // Return unsubscribe function
    return () => {
      this.subscribers = this.subscribers.filter(sub => sub !== callback);
    };
  }

  public submitScore(wallet: string, score: number): void {
    // Validate input
    if (!wallet || typeof score !== 'number') {
      console.error('Invalid score submission:', { wallet, score });
      return;
    }
    
    // Find existing entry or create new one
    let entry = this.leaderboard.find(e => e.wallet === wallet);
    
    if (entry) {
      entry.score = Math.max(entry.score, score);
      entry.gamesPlayed += 1;
      entry.timestamp = Date.now();
    } else {
      entry = {
        id: `entry_${Date.now()}`,
        wallet,
        score,
        timestamp: Date.now(),
        rank: 0,
        gamesPlayed: 1,
        totalWinnings: 0
      };
      this.leaderboard.push(entry);
    }

    // Sort and update ranks
    this.leaderboard.sort((a, b) => b.score - a.score);
    this.leaderboard = this.leaderboard.map((e, index) => ({
      ...e,
      rank: index + 1
    }));

    // Update game stats
    this.gameStats.totalGamesPlayed += 1;
    this.gameStats.lastUpdated = Date.now();

    // Notify subscribers
    setTimeout(() => {
      this.notifySubscribers();
    }, 50);
    
    this.notifySubscribers();
  }

  private saveLeaderboard() {
    try {
      if (typeof window !== 'undefined') {
        localStorage.setItem('snake_arena_leaderboard', JSON.stringify(this.leaderboard));
      }
    } catch (error) {
      console.error('Error saving leaderboard to localStorage:', error);
    }
  }

  private notifySubscribers() {
    // Save leaderboard before notifying
    this.saveLeaderboard();
    
    this.subscribers.forEach(callback => {
      callback({
        leaderboard: [...this.leaderboard],
        stats: { ...this.gameStats }
      });
    });
  }

  public getLeaderboard(): LeaderboardEntry[] {
    return [...this.leaderboard];
  }

  public getGameStats(): GameStats {
    return { ...this.gameStats };
  }

  public resetScores(): void {
    console.log('🔄 Resetting all scores for new tournament...');
    
    // Reset all scores to 0 but keep the players
    this.leaderboard = this.leaderboard.map(entry => ({
      ...entry,
      score: 0,
      timestamp: Date.now(),
      rank: 0
    }));

    // Sort by timestamp (most recent first) since all scores are 0
    this.leaderboard.sort((a, b) => b.timestamp - a.timestamp);

    // Update ranks
    this.leaderboard = this.leaderboard.map((entry, index) => ({
      ...entry,
      rank: index + 1
    }));

    // Update game stats
    this.gameStats.activePlayers = 0; // No active players with 0 scores
    this.gameStats.lastUpdated = Date.now();

    // Save and notify
    this.saveLeaderboard();
    this.notifySubscribers();

    console.log('✅ Scores reset for new tournament:', this.leaderboard.length, 'players');
  }
}

export const leaderboardService = LeaderboardService.getInstance();

// Debug: Log when service is exported
console.log('LeaderboardService exported:', leaderboardService);
