'use client';

import { useEffect, useRef, useState } from 'react';
import * as Phaser from 'phaser';
import { GAME_CONFIG } from '@/lib/gameConfig';
import { SnakeGameLogic, GameStatsManager } from '@/lib/gameLogic';

interface SnakeGameProps {
  onScoreUpdate: (score: number) => void;
  onGameOver: (finalScore: number) => void;
}

export default function SnakeGame({ onScoreUpdate, onGameOver }: SnakeGameProps) {
  const gameRef = useRef<HTMLDivElement>(null);
  const phaserGameRef = useRef<Phaser.Game | null>(null);
  const gameLogicRef = useRef<SnakeGameLogic | null>(null);
  const [score, setScore] = useState(0);
  const [isGameActive, setIsGameActive] = useState(false);

  useEffect(() => {
    if (!gameRef.current) return;

    const config: Phaser.Types.Core.GameConfig = {
      type: Phaser.AUTO,
      width: GAME_CONFIG.CANVAS_WIDTH,
      height: GAME_CONFIG.CANVAS_HEIGHT,
      parent: gameRef.current,
      backgroundColor: GAME_CONFIG.COLORS.BACKGROUND,
      physics: {
        default: 'arcade',
        arcade: {
          gravity: { y: 0 },
          debug: false
        }
      },
      scene: {
        preload() {
          // No assets needed - using graphics primitives
        },
        create() {
          console.log('Phaser scene created');
          
          // Initialize game logic
          gameLogicRef.current = new SnakeGameLogic();
          console.log('Game logic initialized');
          
          // Render functions
          const renderSnake = () => {
            // Clear existing snake graphics
            snakeGraphics.forEach(graphic => graphic.destroy());
            snakeGraphics = [];

            // Render new snake
            const snake = gameLogicRef.current!.getSnake();
            snake.forEach((segment, index) => {
              const graphic = this.add.graphics();
              graphic.fillStyle(GAME_CONFIG.COLORS.SNAKE);
              graphic.fillRect(
                segment.x + 1,
                segment.y + 1,
                GAME_CONFIG.GRID_SIZE - 2,
                GAME_CONFIG.GRID_SIZE - 2
              );
              snakeGraphics.push(graphic);
            });
          };

          const renderFood = () => {
            // Clear existing food graphics
            if (foodGraphics) {
              foodGraphics.destroy();
            }

            // Render new food
            const food = gameLogicRef.current!.getFood();
            if (food) {
              foodGraphics = this.add.graphics();
              foodGraphics.fillStyle(GAME_CONFIG.COLORS.FOOD);
              foodGraphics.fillRect(
                food.x + 1,
                food.y + 1,
                GAME_CONFIG.GRID_SIZE - 2,
                GAME_CONFIG.GRID_SIZE - 2
              );
            }
          };

          const gameLoop = () => {
            if (!gameLogicRef.current) return;

            const updated = gameLogicRef.current.update();
            
            if (updated) {
              const gameState = gameLogicRef.current.getGameState();
              setScore(gameState.score);
              onScoreUpdate(gameState.score);
              
              renderSnake();
              renderFood();
              
              // Schedule next update
              this.time.delayedCall(gameState.gameSpeed, gameLoop, [], this);
            } else {
              // Game over
              const finalScore = gameLogicRef.current.getScore();
              GameStatsManager.updateStats(finalScore);
              onGameOver(finalScore);
              setIsGameActive(false);
            }
          };

          const startGame = () => {
            if (!gameLogicRef.current) {
              console.log('Game logic not initialized');
              return;
            }
            
            console.log('Starting game...');
            gameLogicRef.current.resetGame();
            setIsGameActive(true);
            renderSnake();
            renderFood();
            gameLoop();
          };

          // Input handling
          this.input.keyboard?.on('keydown', (event: KeyboardEvent) => {
            if (!gameLogicRef.current || !isGameActive) return;
            
            switch (event.code) {
              case 'ArrowUp':
                gameLogicRef.current.updateDirection({ x: 0, y: -1 });
                break;
              case 'ArrowDown':
                gameLogicRef.current.updateDirection({ x: 0, y: 1 });
                break;
              case 'ArrowLeft':
                gameLogicRef.current.updateDirection({ x: -1, y: 0 });
                break;
              case 'ArrowRight':
                gameLogicRef.current.updateDirection({ x: 1, y: 0 });
                break;
              case 'Space':
                event.preventDefault();
                gameLogicRef.current.pauseGame();
                break;
            }
          });

          // Touch controls for mobile
          let touchStartX = 0;
          let touchStartY = 0;

          this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
            touchStartX = pointer.x;
            touchStartY = pointer.y;
          });

          this.input.on('pointerup', (pointer: Phaser.Input.Pointer) => {
            if (!gameLogicRef.current || !isGameActive) return;
            
            const deltaX = pointer.x - touchStartX;
            const deltaY = pointer.y - touchStartY;
            const minSwipeDistance = 30;

            if (Math.abs(deltaX) > Math.abs(deltaY) && Math.abs(deltaX) > minSwipeDistance) {
              if (deltaX > 0) {
                gameLogicRef.current.updateDirection({ x: 1, y: 0 });
              } else {
                gameLogicRef.current.updateDirection({ x: -1, y: 0 });
              }
            } else if (Math.abs(deltaY) > minSwipeDistance) {
              if (deltaY > 0) {
                gameLogicRef.current.updateDirection({ x: 0, y: 1 });
              } else {
                gameLogicRef.current.updateDirection({ x: 0, y: -1 });
              }
            }
          });

          // Store startGame function for external access
          (this as any).startGame = startGame;
        }
      }
    };

    phaserGameRef.current = new Phaser.Game(config);

    return () => {
      if (phaserGameRef.current) {
        phaserGameRef.current.destroy(true);
        phaserGameRef.current = null;
        gameLogicRef.current = null;
      }
    };
  }, [onScoreUpdate, onGameOver]);

  // Function to start game from parent component
  const startGame = () => {
    if (phaserGameRef.current?.scene?.scenes[0]) {
      const scene = phaserGameRef.current.scene.scenes[0] as any;
      if (scene.startGame) {
        scene.startGame();
      }
    }
  };

  // Expose startGame function to parent
  useEffect(() => {
    (window as any).startSnakeGame = startGame;
  }, []);

  // Auto-start the game when component mounts
  useEffect(() => {
    const timer = setTimeout(() => {
      startGame();
    }, 1000); // Small delay to ensure Phaser is ready

    return () => clearTimeout(timer);
  }, []);

  return (
    <div className="flex flex-col items-center gap-4">
      <div className="text-center">
        <h2 className="text-2xl font-bold text-green-400 mb-2">Snake Arena</h2>
        <div className="flex items-center justify-center gap-4 mb-4">
          <p className="text-white font-medium">Score: {score}</p>
          {isGameActive && (
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse"></div>
              <span className="text-green-400 text-sm">Playing</span>
            </div>
          )}
        </div>
      </div>
      
      <div 
        ref={gameRef} 
        className="border-2 border-green-400 rounded-lg overflow-hidden shadow-lg"
        style={{ 
          touchAction: 'none',
          width: `${GAME_CONFIG.CANVAS_WIDTH}px`,
          height: `${GAME_CONFIG.CANVAS_HEIGHT}px`,
          maxWidth: '100%',
          maxHeight: '60vh'
        }}
      />
      
      <div className="text-sm text-gray-400 text-center max-w-md px-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
          <div>
            <p className="font-medium text-white mb-1">🎮 Controls</p>
            <p className="text-xs">Desktop: Arrow keys</p>
            <p className="text-xs">Mobile: Swipe in any direction</p>
          </div>
          <div>
            <p className="font-medium text-white mb-1">🍎 Objective</p>
            <p className="text-xs">Eat red food to grow and score points</p>
            <p className="text-xs">Avoid walls and your own tail</p>
          </div>
        </div>
        <p className="text-xs text-gray-500">
          Press SPACE to pause • Game speed increases as you score!
        </p>
      </div>
    </div>
  );
}
