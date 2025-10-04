'use client';

import { useState, useEffect } from 'react';
import { RewardCalculator, RewardCalculation } from '@/lib/rewardCalculator';
import { useWalletContext } from '@/lib/walletContext';

interface RewardDisplayProps {
  score: number;
  duration: number;
  isVisible: boolean;
  onClose: () => void;
}

export default function RewardDisplay({ score, duration, isVisible, onClose }: RewardDisplayProps) {
  const { publicKey } = useWalletContext();
  const [calculation, setCalculation] = useState<RewardCalculation | null>(null);
  const [isAnimating, setIsAnimating] = useState(false);

  useEffect(() => {
    if (isVisible && score > 0 && duration > 0) {
      const rewardCalc = RewardCalculator.calculateReward({ score, duration });
      setCalculation(rewardCalc);
      setIsAnimating(true);
      
      // Auto-close after 5 seconds
      const timer = setTimeout(() => {
        onClose();
      }, 5000);

      return () => clearTimeout(timer);
    }
  }, [isVisible, score, duration, onClose]);

  if (!isVisible || !calculation || !publicKey) {
    return null;
  }

  const formatDuration = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return mins > 0 ? `${mins}m ${secs}s` : `${secs}s`;
  };

  const getRewardTier = (reward: number): { tier: string; color: string; emoji: string } => {
    if (reward >= 0.01) return { tier: 'Excellent', color: 'text-[#00ffff]', emoji: '🏆' };
    if (reward >= 0.005) return { tier: 'Great', color: 'text-[#00ff41]', emoji: '🥇' };
    if (reward >= 0.002) return { tier: 'Good', color: 'text-yellow-400', emoji: '🥈' };
    if (reward >= 0.001) return { tier: 'Nice', color: 'text-orange-400', emoji: '🥉' };
    return { tier: 'Keep Trying', color: 'text-gray-400', emoji: '🎮' };
  };

  const rewardTier = getRewardTier(calculation.finalReward);

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 backdrop-blur-sm">
      <div className="bg-black/90 border-2 border-[#00ff41]/50 rounded-lg p-8 max-w-md w-full mx-4 neon-border">
        <div className="text-center">
          {/* Header */}
          <div className="mb-6">
            <div className={`text-6xl mb-4 ${isAnimating ? 'animate-bounce' : ''}`}>
              {rewardTier.emoji}
            </div>
            <h2 className={`text-2xl font-bold ${rewardTier.color} neon-text`}>
              {rewardTier.tier} Game!
            </h2>
          </div>

          {/* Score Display */}
          <div className="mb-6">
            <div className="text-4xl font-bold text-[#00ff41] neon-text mb-2">
              {score.toLocaleString()}
            </div>
            <div className="text-[#00ff41]/80">Points Scored</div>
          </div>

          {/* Session Info */}
          <div className="grid grid-cols-2 gap-4 mb-6 text-sm">
            <div className="bg-black/40 rounded p-3">
              <div className="text-[#00ff41]/60">Duration</div>
              <div className="text-[#00ff41] font-bold">{formatDuration(duration)}</div>
            </div>
            <div className="bg-black/40 rounded p-3">
              <div className="text-[#00ff41]/60">Score Rate</div>
              <div className="text-[#00ff41] font-bold">
                {Math.round(score / duration)} pts/s
              </div>
            </div>
          </div>

          {/* Reward Breakdown */}
          <div className="mb-6">
            <h3 className="text-lg font-bold text-[#00ff41] mb-3 neon-text">Reward Breakdown</h3>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-[#00ff41]/80">Base Reward:</span>
                <span className="text-[#00ff41] font-bold">
                  {calculation.baseReward.toFixed(4)} SOL
                </span>
              </div>
              
              {calculation.durationBonus > 0 && (
                <div className="flex justify-between">
                  <span className="text-[#00ff41]/80">Duration Bonus:</span>
                  <span className="text-[#00ffff] font-bold">
                    +{calculation.durationBonus.toFixed(4)} SOL
                  </span>
                </div>
              )}
              
              {calculation.shortSessionPenalty < 1 && (
                <div className="flex justify-between">
                  <span className="text-red-400/80">Short Session Penalty:</span>
                  <span className="text-red-400 font-bold">
                    -{((1 - calculation.shortSessionPenalty) * 100).toFixed(0)}%
                  </span>
                </div>
              )}
              
              <div className="border-t border-[#00ff41]/30 pt-2 mt-3">
                <div className="flex justify-between">
                  <span className="text-[#00ff41] font-bold">Total Reward:</span>
                  <span className="text-[#00ffff] font-bold text-lg neon-text">
                    {calculation.finalReward.toFixed(4)} SOL
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Tips */}
          {calculation.finalReward < 0.005 && (
            <div className="mb-6 p-3 bg-[#00ff41]/10 border border-[#00ff41]/30 rounded">
              <div className="text-xs text-[#00ff41]/80">
                💡 Tip: Play for longer sessions (10+ seconds) to avoid penalties and earn duration bonuses!
              </div>
            </div>
          )}

          {/* Actions */}
          <div className="flex gap-3">
            <button
              onClick={onClose}
              className="flex-1 px-4 py-2 bg-[#00ff41] hover:bg-[#33ff66] text-black font-bold rounded transition-colors neon-glow"
            >
              Continue
            </button>
            <button
              onClick={() => {
                onClose();
                // Trigger new game - this would be handled by parent component
                window.dispatchEvent(new CustomEvent('startNewGame'));
              }}
              className="flex-1 px-4 py-2 bg-[#00ffff] hover:bg-[#33ffff] text-black font-bold rounded transition-colors neon-glow"
            >
              Play Again
            </button>
          </div>

          {/* Wallet Info */}
          <div className="mt-4 text-xs text-[#00ff41]/60">
            Rewards will be credited to: {publicKey.toString().slice(0, 8)}...{publicKey.toString().slice(-8)}
          </div>
        </div>
      </div>
    </div>
  );
}
