'use client';

import { useState } from 'react';

interface GameModalProps {
  isOpen: boolean;
  onClose: () => void;
  finalScore: number;
  onPlayAgain: () => void;
}

export default function GameModal({ isOpen, onClose, finalScore, onPlayAgain }: GameModalProps) {
  if (!isOpen) return null;

  const getScoreMessage = (score: number) => {
    if (score >= 500) return "🏆 Legendary! You're a Snake master!";
    if (score >= 300) return "🔥 Excellent! Great performance!";
    if (score >= 150) return "👍 Good job! Keep practicing!";
    if (score >= 50) return "🎯 Not bad! You're getting better!";
    return "💪 Keep trying! Practice makes perfect!";
  };

  const getScoreColor = (score: number) => {
    if (score >= 500) return "text-yellow-400";
    if (score >= 300) return "text-orange-400";
    if (score >= 150) return "text-green-400";
    if (score >= 50) return "text-blue-400";
    return "text-purple-400";
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-gray-800 rounded-lg p-6 max-w-md w-full border border-gray-600">
        <div className="text-center">
          <div className="text-4xl mb-4">🐍</div>
          <h2 className="text-2xl font-bold text-white mb-2">Game Over!</h2>
          <div className={`text-xl font-bold mb-4 ${getScoreColor(finalScore)}`}>
            Score: {finalScore}
          </div>
          <div className="text-gray-300 mb-6">
            {getScoreMessage(finalScore)}
          </div>
          
          <div className="space-y-3">
            <button
              onClick={onPlayAgain}
              className="w-full bg-green-600 hover:bg-green-700 text-white font-bold py-3 px-6 rounded-lg transition-colors"
            >
              🎮 Play Again
            </button>
            
            <button
              onClick={onClose}
              className="w-full bg-gray-600 hover:bg-gray-700 text-white font-bold py-3 px-6 rounded-lg transition-colors"
            >
              Close
            </button>
          </div>
          
          {finalScore > 100 && (
            <div className="mt-4 p-3 bg-purple-900/30 border border-purple-500/30 rounded-lg">
              <div className="text-sm text-purple-300">
                🏆 Great score! You might be on the leaderboard!
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
