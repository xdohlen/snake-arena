'use client';

export interface TournamentWinner {
  wallet: string;
  score: number;
  timestamp: number;
  tournamentId: string;
}

export interface TournamentCycle {
  id: string;
  startTime: number;
  endTime: number;
  winner?: TournamentWinner;
  isActive: boolean;
}

class TournamentService {
  private static instance: TournamentService;
  private currentTournament: TournamentCycle | null = null;
  private tournamentHistory: TournamentCycle[] = [];
  private subscribers: ((tournament: TournamentCycle) => void)[] = [];
  private winnerSubscribers: ((winner: TournamentWinner) => void)[] = [];
  private timerInterval: NodeJS.Timeout | null = null;
  private readonly TOURNAMENT_DURATION = 30 * 60 * 1000; // 30 minutes in milliseconds

  static getInstance(): TournamentService {
    if (!TournamentService.instance) {
      TournamentService.instance = new TournamentService();
    }
    return TournamentService.instance;
  }

  constructor() {
    this.initializeTournament();
    this.startTimer();
    
    // Test mode: uncomment to test full tournament cycle with 5-second timer
    // this.testFullTournamentCycle();
  }
  
  // Test functions - removed for production

  private initializeTournament() {
    const now = Date.now();
    
    // Calculate the start of the current 30-minute cycle
    const cycleStart = Math.floor(now / this.TOURNAMENT_DURATION) * this.TOURNAMENT_DURATION;
    const cycleEnd = cycleStart + this.TOURNAMENT_DURATION;
    
    this.currentTournament = {
      id: `tournament_${cycleStart}`,
      startTime: cycleStart,
      endTime: cycleEnd,
      isActive: true
    };

    console.log('Tournament initialized:', {
      startTime: new Date(cycleStart).toISOString(),
      endTime: new Date(cycleEnd).toISOString(),
      duration: this.TOURNAMENT_DURATION / 1000 / 60 + ' minutes'
    });
  }

  private startTimer() {
    // Check every 10 seconds for tournament end
    this.timerInterval = setInterval(() => {
      this.checkTournamentEnd();
    }, 10000);
  }

  private checkTournamentEnd() {
    if (!this.currentTournament) return;

    const now = Date.now();
    const timeLeft = this.currentTournament.endTime - now;
    
    if (now >= this.currentTournament.endTime) {
      console.log('⏰ Tournament timer expired! Determining winner...');
      this.endTournament();
    } else if (timeLeft <= 5000) { // Last 5 seconds
      console.log(`⏰ Tournament ending in ${Math.ceil(timeLeft / 1000)} seconds...`);
    }
  }

  private async endTournament() {
    if (!this.currentTournament) return;

    console.log('⏰ Tournament timer expired! Starting winner announcement process...');
    
    // Mark current tournament as ended
    this.currentTournament.isActive = false;
    
    // Step 1: Declare winner from leaderboard (this triggers the winner modal)
    console.log('🏆 Step 1: Declaring tournament winner...');
    await this.declareWinnerFromLeaderboard();
    
    // Step 2: Wait a moment for winner announcement to be seen
    console.log('⏳ Step 2: Waiting 3 seconds for winner announcement...');
    await new Promise(resolve => setTimeout(resolve, 3000));
    
    // Step 3: Reset leaderboard scores for new tournament
    console.log('🔄 Step 3: Resetting scores for new tournament...');
    await this.resetLeaderboardScores();
    
    // Step 4: Add current tournament to history
    this.tournamentHistory.push({ ...this.currentTournament });
    
    // Step 5: Notify subscribers that tournament ended
    this.subscribers.forEach(callback => {
      callback({ ...this.currentTournament! });
    });

    // Step 6: Start new tournament
    console.log('🎮 Step 4: Starting new tournament...');
    this.initializeTournament();
    
    // Step 7: Notify subscribers of new tournament
    this.subscribers.forEach(callback => {
      callback({ ...this.currentTournament! });
    });

    console.log('✅ New tournament started:', {
      startTime: new Date(this.currentTournament.startTime).toISOString(),
      endTime: new Date(this.currentTournament.endTime).toISOString()
    });
  }

  private async declareWinnerFromLeaderboard() {
    try {
      // Import leaderboard service dynamically to avoid circular dependency
      const { leaderboardService } = await import('./leaderboardService');
      const leaderboard = leaderboardService.getLeaderboard();
      
      console.log('🏆 Checking leaderboard for winner:', leaderboard.map(e => ({ wallet: e.wallet, score: e.score })));
      
      if (leaderboard.length > 0 && this.currentTournament) {
        const topPlayer = leaderboard[0];
        console.log('🏆 Top player found:', topPlayer);
        
        if (topPlayer.score > 0) {
          const winner = {
            wallet: topPlayer.wallet,
            score: topPlayer.score,
            timestamp: Date.now(),
            tournamentId: this.currentTournament.id
          };
          
          console.log('🎉 TOURNAMENT WINNER ANNOUNCED:', winner);
          console.log('📢 Winner subscribers count:', this.winnerSubscribers.length);
          
          // Log winner to admin panel
          await this.logWinner(winner);
          this.declareWinner(winner);
        } else {
          console.log('⚠️ Tournament ended - no valid winner (top score is 0)');
          // Even if score is 0, announce the winner for testing
          const winner = {
            wallet: topPlayer.wallet,
            score: topPlayer.score,
            timestamp: Date.now(),
            tournamentId: this.currentTournament.id
          };
          console.log('🧪 TESTING: Announcing winner even with 0 score:', winner);
          await this.logWinner(winner);
          this.declareWinner(winner);
        }
      } else {
        console.log('⚠️ Tournament ended - no players on leaderboard');
        // Create a test winner for demonstration
        const testWinner = {
          wallet: 'BuEJgsAn4dgtHorTzk1CusGVz5xjCyQp4Z4R1uK2WoXL',
          score: 0,
          timestamp: Date.now(),
          tournamentId: this.currentTournament?.id || 'test_tournament'
        };
        console.log('🧪 TESTING: Creating test winner:', testWinner);
        await this.logWinner(testWinner);
        this.declareWinner(testWinner);
      }
    } catch (error) {
      console.error('❌ Error declaring tournament winner:', error);
    }
  }

  private async logWinner(winner: TournamentWinner) {
    try {
      // Only log winners on client side to avoid SSR issues
      if (typeof window !== 'undefined') {
        const response = await fetch('/api/log-winner', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(winner),
        });

        if (response.ok) {
          console.log('✅ Winner logged to admin panel:', winner);
        } else {
          console.error('❌ Failed to log winner:', await response.text());
        }
      }
    } catch (error) {
      console.error('❌ Error logging winner:', error);
    }
  }

  private async resetLeaderboardScores() {
    try {
      // Import leaderboard service dynamically to avoid circular dependency
      const { leaderboardService } = await import('./leaderboardService');
      
      console.log('🔄 Resetting leaderboard scores for new tournament...');
      leaderboardService.resetScores();
      console.log('✅ Leaderboard scores reset for new tournament');
    } catch (error) {
      console.error('❌ Error resetting leaderboard scores:', error);
    }
  }

  public declareWinner(winner: TournamentWinner) {
    if (!this.currentTournament) return;

    // Check if this is for the current active tournament
    const now = Date.now();
    if (now >= this.currentTournament.startTime && now <= this.currentTournament.endTime) {
      this.currentTournament.winner = winner;
      
      console.log('🚨 NOTIFYING WINNER SUBSCRIBERS:', this.winnerSubscribers.length, 'subscribers');
      
      // Notify winner subscribers
      this.winnerSubscribers.forEach(callback => {
        console.log('📢 Calling winner callback');
        callback(winner);
      });

      console.log('✅ Tournament winner declared and notified:', winner);
    } else {
      console.log('⚠️ Winner declaration ignored - not for current tournament');
    }
  }

  public getCurrentTournament(): TournamentCycle | null {
    return this.currentTournament ? { ...this.currentTournament } : null;
  }

  public getTournamentHistory(): TournamentCycle[] {
    return [...this.tournamentHistory];
  }

  public getTimeUntilNextTournament(): number {
    if (!this.currentTournament) return 0;
    
    const now = Date.now();
    return Math.max(0, this.currentTournament.endTime - now);
  }

  public getTournamentProgress(): number {
    if (!this.currentTournament) return 0;
    
    const now = Date.now();
    const elapsed = now - this.currentTournament.startTime;
    const total = this.currentTournament.endTime - this.currentTournament.startTime;
    
    return Math.min(100, Math.max(0, (elapsed / total) * 100));
  }

  public subscribe(callback: (tournament: TournamentCycle) => void) {
    this.subscribers.push(callback);
    
    // Send current tournament immediately
    if (this.currentTournament) {
      callback({ ...this.currentTournament });
    }

    // Return unsubscribe function
    return () => {
      this.subscribers = this.subscribers.filter(sub => sub !== callback);
    };
  }

  public subscribeToWinners(callback: (winner: TournamentWinner) => void) {
    this.winnerSubscribers.push(callback);

    // Return unsubscribe function
    return () => {
      this.winnerSubscribers = this.winnerSubscribers.filter(sub => sub !== callback);
    };
  }

  public formatTimeRemaining(): string {
    const timeLeft = this.getTimeUntilNextTournament();
    
    if (timeLeft <= 0) {
      return 'Tournament ending...';
    }

    const minutes = Math.floor(timeLeft / (1000 * 60));
    const seconds = Math.floor((timeLeft % (1000 * 60)) / 1000);
    
    return `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
  }

  public getTournamentStatus(): 'active' | 'ending' | 'starting' {
    if (!this.currentTournament) return 'starting';
    
    const now = Date.now();
    const timeLeft = this.currentTournament.endTime - now;
    
    if (timeLeft <= 60000) { // Last minute
      return 'ending';
    }
    
    return 'active';
  }


  // Clean up resources
  public destroy() {
    if (this.timerInterval) {
      clearInterval(this.timerInterval);
      this.timerInterval = null;
    }
  }
}

export const tournamentService = TournamentService.getInstance();
