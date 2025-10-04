'use client';

import { useState, useEffect, useRef } from 'react';
import { useWalletContext } from '@/lib/walletContext';

interface GameSession {
  id: string;
  startTime: number;
  endTime?: number;
  score: number;
  duration: number; // in seconds
  reward: number; // in SOL
  wallet: string;
  status: 'active' | 'completed' | 'abandoned';
}

interface GameSessionTrackerProps {
  isGameActive: boolean;
  currentScore: number;
  onSessionComplete: (session: GameSession) => void;
}

export default function GameSessionTracker({ 
  isGameActive, 
  currentScore, 
  onSessionComplete 
}: GameSessionTrackerProps) {
  const { publicKey } = useWalletContext();
  const [currentSession, setCurrentSession] = useState<GameSession | null>(null);
  const [sessions, setSessions] = useState<GameSession[]>([]);
  const sessionStartTime = useRef<number>(0);

  // Calculate reward based on score and duration
  const calculateReward = (score: number, duration: number): number => {
    // Base reward: score × 0.001 SOL
    const baseReward = score * 0.001;
    
    // Bonus for longer sessions (encourages sustained play)
    const durationBonus = Math.min(duration / 60, 0.01); // Max 0.01 SOL bonus for 60+ seconds
    
    // Penalty for very short sessions (prevents farming)
    const shortSessionPenalty = duration < 10 ? 0.5 : 1;
    
    return Math.max(0, (baseReward + durationBonus) * shortSessionPenalty);
  };

  // Start new session
  useEffect(() => {
    if (isGameActive && publicKey && !currentSession) {
      const sessionId = `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      const startTime = Date.now();
      sessionStartTime.current = startTime;

      const newSession: GameSession = {
        id: sessionId,
        startTime,
        score: 0,
        duration: 0,
        reward: 0,
        wallet: publicKey.toString(),
        status: 'active'
      };

      setCurrentSession(newSession);
      console.log('Game session started:', sessionId);
    }
  }, [isGameActive, publicKey, currentSession]);

  // End session
  useEffect(() => {
    if (!isGameActive && currentSession && currentSession.status === 'active') {
      const endTime = Date.now();
      const duration = Math.floor((endTime - currentSession.startTime) / 1000);
      const reward = calculateReward(currentScore, duration);

      const completedSession: GameSession = {
        ...currentSession,
        endTime,
        score: currentScore,
        duration,
        reward,
        status: 'completed'
      };

      setCurrentSession(completedSession);
      setSessions(prev => [completedSession, ...prev.slice(0, 9)]); // Keep last 10 sessions
      
      // Notify parent component
      onSessionComplete(completedSession);
      
      console.log('Game session completed:', {
        score: currentScore,
        duration: `${duration}s`,
        reward: `${reward.toFixed(4)} SOL`
      });

      // Clear current session after a delay
      setTimeout(() => {
        setCurrentSession(null);
      }, 3000);
    }
  }, [isGameActive, currentSession, currentScore, onSessionComplete]);

  // Update current session score
  useEffect(() => {
    if (currentSession && isGameActive) {
      setCurrentSession(prev => prev ? { ...prev, score: currentScore } : null);
    }
  }, [currentScore, isGameActive, currentSession]);

  // Get session statistics
  const getSessionStats = () => {
    const completedSessions = sessions.filter(s => s.status === 'completed');
    if (completedSessions.length === 0) return null;

    const totalScore = completedSessions.reduce((sum, s) => sum + s.score, 0);
    const totalReward = completedSessions.reduce((sum, s) => sum + s.reward, 0);
    const avgScore = totalScore / completedSessions.length;
    const bestScore = Math.max(...completedSessions.map(s => s.score));
    const totalDuration = completedSessions.reduce((sum, s) => sum + s.duration, 0);

    return {
      totalGames: completedSessions.length,
      totalScore,
      totalReward,
      avgScore: Math.round(avgScore),
      bestScore,
      totalDuration
    };
  };

  const stats = getSessionStats();

  if (!publicKey) {
    return (
      <div className="bg-black/40 border border-[#00ff41]/30 rounded-lg p-4 neon-border">
        <div className="text-center text-[#00ff41]/60">
          Connect wallet to track game sessions
        </div>
      </div>
    );
  }

  return (
    <div className="bg-black/40 border border-[#00ff41]/30 rounded-lg p-4 neon-border">
      <h3 className="text-lg font-bold text-[#00ff41] mb-3 neon-text">🎮 Session Tracker</h3>
      
      {/* Current Session */}
      {currentSession && currentSession.status === 'active' && (
        <div className="mb-4 p-3 bg-[#00ff41]/10 border border-[#00ff41]/30 rounded-lg">
          <div className="flex justify-between items-center text-sm">
            <span className="text-[#00ff41]/80">Current Session:</span>
            <span className="text-[#00ff41] font-bold">{currentScore} pts</span>
          </div>
          <div className="flex justify-between items-center text-xs mt-1">
            <span className="text-[#00ff41]/60">Potential Reward:</span>
            <span className="text-[#00ff41]/80">
              {calculateReward(currentScore, Math.floor((Date.now() - currentSession.startTime) / 1000)).toFixed(4)} SOL
            </span>
          </div>
        </div>
      )}

      {/* Session Statistics */}
      {stats && (
        <div className="space-y-2">
          <div className="grid grid-cols-2 gap-2 text-xs">
            <div className="bg-black/20 rounded p-2">
              <div className="text-[#00ff41]/60">Games Played</div>
              <div className="text-[#00ff41] font-bold">{stats.totalGames}</div>
            </div>
            <div className="bg-black/20 rounded p-2">
              <div className="text-[#00ff41]/60">Best Score</div>
              <div className="text-[#00ff41] font-bold">{stats.bestScore}</div>
            </div>
            <div className="bg-black/20 rounded p-2">
              <div className="text-[#00ff41]/60">Avg Score</div>
              <div className="text-[#00ff41] font-bold">{stats.avgScore}</div>
            </div>
            <div className="bg-black/20 rounded p-2">
              <div className="text-[#00ff41]/60">Total Rewards</div>
              <div className="text-[#00ffff] font-bold">{stats.totalReward.toFixed(4)} SOL</div>
            </div>
          </div>
        </div>
      )}

      {/* Recent Sessions */}
      {sessions.length > 0 && (
        <div className="mt-4">
          <div className="text-sm text-[#00ff41]/80 mb-2">Recent Sessions:</div>
          <div className="space-y-1 max-h-32 overflow-y-auto">
            {sessions.slice(0, 5).map((session) => (
              <div key={session.id} className="flex justify-between items-center text-xs p-2 bg-black/20 rounded">
                <div>
                  <span className="text-[#00ff41]">{session.score} pts</span>
                  <span className="text-[#00ff41]/60 ml-2">({session.duration}s)</span>
                </div>
                <div className="text-[#00ffff] font-bold">
                  +{session.reward.toFixed(4)} SOL
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {!stats && !currentSession && (
        <div className="text-center text-[#00ff41]/60 text-sm">
          Start a game to begin tracking sessions
        </div>
      )}
    </div>
  );
}
