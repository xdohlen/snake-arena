'use client';

import dynamic from 'next/dynamic';

// Dynamically import SimpleSnakeGame with no SSR
const SnakeGame = dynamic(() => import('./SimpleSnakeGame'), {
  ssr: false,
  loading: () => (
    <div className="flex flex-col items-center gap-4">
      <div className="text-center">
        <h2 className="text-2xl font-bold text-green-400 mb-2">Snake Arena</h2>
        <div className="flex items-center justify-center gap-4 mb-4">
          <div className="w-6 h-6 border-2 border-green-400 border-t-transparent rounded-full animate-spin"></div>
          <p className="text-white font-medium">Loading game...</p>
        </div>
      </div>
      
      <div 
        className="border-2 border-green-400 rounded-lg overflow-hidden shadow-lg bg-gray-800 flex items-center justify-center"
        style={{ 
          width: '800px',
          height: '600px',
          maxWidth: '100%',
          maxHeight: '60vh'
        }}
      >
        <div className="text-gray-400">Initializing Snake Arena...</div>
      </div>
    </div>
  )
});

interface SnakeGameWrapperProps {
  onScoreUpdate: (score: number) => void;
  onGameOver: (finalScore: number) => void;
}

export default function SnakeGameWrapper(props: SnakeGameWrapperProps) {
  return <SnakeGame {...props} />;
}
