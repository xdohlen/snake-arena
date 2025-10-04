export interface RewardCalculation {
  baseReward: number;
  durationBonus: number;
  shortSessionPenalty: number;
  finalReward: number;
  breakdown: {
    scoreMultiplier: number;
    durationThreshold: number;
    maxDurationBonus: number;
    shortSessionThreshold: number;
  };
}

export interface SessionData {
  score: number;
  duration: number; // in seconds
  gameMode?: 'classic' | 'speed' | 'endless';
}

export class RewardCalculator {
  // Configuration constants
  private static readonly BASE_MULTIPLIER = 0.001; // 1 point = 0.001 SOL
  private static readonly DURATION_BONUS_RATE = 1 / 6000; // Bonus per second, max at 60s
  private static readonly MAX_DURATION_BONUS = 0.01; // Maximum 0.01 SOL bonus
  private static readonly SHORT_SESSION_THRESHOLD = 10; // seconds
  private static readonly SHORT_SESSION_PENALTY = 0.5; // 50% penalty for sessions < 10s

  // Game mode multipliers
  private static readonly MODE_MULTIPLIERS = {
    classic: 1.0,
    speed: 1.2, // 20% bonus for speed mode
    endless: 1.5, // 50% bonus for endless mode
  };

  /**
   * Calculate reward for a game session
   */
  static calculateReward(sessionData: SessionData): RewardCalculation {
    const { score, duration, gameMode = 'classic' } = sessionData;
    
    // Base reward from score
    const baseReward = score * this.BASE_MULTIPLIER * this.MODE_MULTIPLIERS[gameMode];
    
    // Duration bonus (encourages sustained play)
    const durationBonus = Math.min(
      duration * this.DURATION_BONUS_RATE,
      this.MAX_DURATION_BONUS
    );
    
    // Short session penalty (prevents farming)
    const shortSessionPenalty = duration < this.SHORT_SESSION_THRESHOLD 
      ? this.SHORT_SESSION_PENALTY 
      : 1.0;
    
    // Final reward calculation
    const finalReward = Math.max(0, (baseReward + durationBonus) * shortSessionPenalty);

    return {
      baseReward,
      durationBonus,
      shortSessionPenalty,
      finalReward,
      breakdown: {
        scoreMultiplier: this.BASE_MULTIPLIER * this.MODE_MULTIPLIERS[gameMode],
        durationThreshold: this.SHORT_SESSION_THRESHOLD,
        maxDurationBonus: this.MAX_DURATION_BONUS,
        shortSessionThreshold: this.SHORT_SESSION_THRESHOLD,
      }
    };
  }

  /**
   * Calculate potential reward for current session
   */
  static calculatePotentialReward(currentScore: number, currentDuration: number, gameMode: 'classic' | 'speed' | 'endless' = 'classic'): number {
    return this.calculateReward({
      score: currentScore,
      duration: currentDuration,
      gameMode
    }).finalReward;
  }

  /**
   * Get reward breakdown for display
   */
  static getRewardBreakdown(sessionData: SessionData): {
    scoreReward: string;
    durationBonus: string;
    totalReward: string;
    penalty?: string;
  } {
    const calculation = this.calculateReward(sessionData);
    
    const result = {
      scoreReward: `${calculation.baseReward.toFixed(4)} SOL`,
      durationBonus: `+${calculation.durationBonus.toFixed(4)} SOL`,
      totalReward: `${calculation.finalReward.toFixed(4)} SOL`,
    };

    if (calculation.shortSessionPenalty < 1) {
      result.penalty = `-${((1 - calculation.shortSessionPenalty) * 100).toFixed(0)}% (short session)`;
    }

    return result;
  }

  /**
   * Estimate rewards for different score targets
   */
  static getRewardEstimates(gameMode: 'classic' | 'speed' | 'endless' = 'classic'): Array<{
    score: number;
    reward: number;
    duration: number;
  }> {
    const scoreTargets = [100, 250, 500, 750, 1000, 1500, 2000];
    const durations = [30, 60, 90, 120, 180]; // seconds

    return scoreTargets.map(score => {
      // Estimate duration based on score (rough approximation)
      const estimatedDuration = Math.min(score / 10, 180); // Max 3 minutes
      
      const calculation = this.calculateReward({
        score,
        duration: estimatedDuration,
        gameMode
      });

      return {
        score,
        reward: calculation.finalReward,
        duration: estimatedDuration
      };
    });
  }

  /**
   * Validate if a reward is legitimate (anti-cheat)
   */
  static validateReward(sessionData: SessionData): {
    isValid: boolean;
    reason?: string;
    suspiciousFactors: string[];
  } {
    const { score, duration } = sessionData;
    const suspiciousFactors: string[] = [];

    // Check for impossibly high scores
    if (score > 10000) {
      suspiciousFactors.push('Extremely high score');
    }

    // Check for impossibly fast completion
    if (duration < 5 && score > 500) {
      suspiciousFactors.push('High score with very short duration');
    }

    // Check for unrealistic score-to-duration ratio
    const scorePerSecond = score / duration;
    if (scorePerSecond > 50) { // More than 50 points per second is suspicious
      suspiciousFactors.push('Unrealistic score per second ratio');
    }

    // Check for very long sessions with low scores
    if (duration > 600 && score < 100) { // 10+ minutes with less than 100 points
      suspiciousFactors.push('Very long session with low score');
    }

    const isValid = suspiciousFactors.length === 0;
    const reason = suspiciousFactors.length > 0 
      ? `Suspicious activity detected: ${suspiciousFactors.join(', ')}`
      : undefined;

    return {
      isValid,
      reason,
      suspiciousFactors
    };
  }
}
