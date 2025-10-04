'use client';

import { useEffect, useRef, useState } from 'react';
import { GAME_CONFIG } from '@/lib/gameConfig';
import { useWalletContext } from '@/lib/walletContext';
import { leaderboardService } from '@/lib/leaderboardService';
import { useBonusPointsContext } from '@/lib/bonusPointsContext';

interface SimpleSnakeGameProps {
  onScoreUpdate: (score: number) => void;
  onGameOver: (finalScore: number, duration: number) => void;
}

export default function SimpleSnakeGame({ onScoreUpdate, onGameOver }: SimpleSnakeGameProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const gameLoopRef = useRef<number>();
  const [score, setScore] = useState(0);
  const [isGameActive, setIsGameActive] = useState(false);
  const [gameStartTime, setGameStartTime] = useState<number>(0);
  const [bonusPointsUsed, setBonusPointsUsed] = useState(0);
  const { publicKey } = useWalletContext();
  const { bonusPoints, useBonusPoints, hasBonusPoints } = useBonusPointsContext();

  // Game state
  const gameStateRef = useRef({
    snake: [{ x: 10, y: 10 }],
    food: { x: 15, y: 15 },
    direction: { x: 1, y: 0 },
    nextDirection: { x: 1, y: 0 },
    score: 0,
    gameSpeed: 200
  });

  const draw = () => {
    const canvas = canvasRef.current;
    if (!canvas) {
      console.log('Canvas not available for drawing');
      return;
    }

    const ctx = canvas.getContext('2d');
    if (!ctx) {
      console.log('Canvas context not available');
      return;
    }

    const state = gameStateRef.current;
    const cellSize = GAME_CONFIG.GRID_SIZE;

    // Clear canvas
    ctx.fillStyle = GAME_CONFIG.COLORS.BACKGROUND;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Draw grid lines
    ctx.strokeStyle = '#333333';
    ctx.lineWidth = 1;
    
    // Vertical lines
    for (let x = 0; x <= canvas.width; x += cellSize) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, canvas.height);
      ctx.stroke();
    }
    
    // Horizontal lines
    for (let y = 0; y <= canvas.height; y += cellSize) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(canvas.width, y);
      ctx.stroke();
    }

    // Draw snake
    ctx.fillStyle = GAME_CONFIG.COLORS.SNAKE;
    state.snake.forEach((segment, index) => {
      ctx.fillRect(
        segment.x * cellSize + 1,
        segment.y * cellSize + 1,
        cellSize - 2,
        cellSize - 2
      );
    });

    // Draw food
    ctx.fillStyle = GAME_CONFIG.COLORS.FOOD;
    ctx.fillRect(
      state.food.x * cellSize + 1,
      state.food.y * cellSize + 1,
      cellSize - 2,
      cellSize - 2
    );
    
    console.log('Draw completed - Snake at:', state.snake[0], 'Food at:', state.food);
  };

  const update = () => {
    const state = gameStateRef.current;
    const canvas = canvasRef.current;
    if (!canvas) return;
    
    console.log('Game update - Snake position:', state.snake[0], 'Direction:', state.direction);
    
    // Update direction
    state.direction = { ...state.nextDirection };

    // Move snake head
    const head = { ...state.snake[0] };
    head.x += state.direction.x;
    head.y += state.direction.y;

    const maxX = Math.floor(canvas.width / GAME_CONFIG.GRID_SIZE);
    const maxY = Math.floor(canvas.height / GAME_CONFIG.GRID_SIZE);

    // Check wall collision
    if (head.x < 0 || head.x >= maxX || head.y < 0 || head.y >= maxY) {
      console.log('Wall collision detected');
      gameOver();
      return;
    }

    // Check self collision
    if (state.snake.some(segment => segment.x === head.x && segment.y === head.y)) {
      console.log('Self collision detected');
      gameOver();
      return;
    }

    state.snake.unshift(head);

    // Check food collision
    if (head.x === state.food.x && head.y === state.food.y) {
      console.log('Food eaten!');
      state.score += GAME_CONFIG.POINTS_PER_FOOD;
      setScore(state.score);
      onScoreUpdate(state.score);
      
      // Generate new food
      do {
        state.food.x = Math.floor(Math.random() * maxX);
        state.food.y = Math.floor(Math.random() * maxY);
      } while (state.snake.some(segment => 
        segment.x === state.food.x && segment.y === state.food.y
      ));

      // Increase speed
      state.gameSpeed = Math.max(100, state.gameSpeed - 5);
    } else {
      state.snake.pop();
    }
  };

  const gameOver = () => {
    console.log('Game Over called - Final score:', gameStateRef.current.score);
    setIsGameActive(false);
    if (gameLoopRef.current) {
      clearInterval(gameLoopRef.current);
    }
    
    // Calculate game duration
    const duration = Math.floor((Date.now() - gameStartTime) / 1000);
    console.log('Game duration:', duration, 'seconds');
    
    // Submit score to leaderboard if wallet is connected (track all games, even 0 score)
    if (publicKey) {
      const walletAddress = publicKey.toString();
      const finalScore = gameStateRef.current.score;
      
      // Submit score to leaderboard
      leaderboardService.submitScore(walletAddress, finalScore);
      
      // Add a small delay to ensure game state is fully updated
      setTimeout(() => {
        leaderboardService.submitScore(walletAddress, finalScore);
        
        // Double-check submission after another delay
        setTimeout(() => {
          const currentLeaderboard = leaderboardService.getLeaderboard();
          const userEntry = currentLeaderboard.find(e => e.wallet === walletAddress);
          
          if (!userEntry || userEntry.score < finalScore) {
            leaderboardService.submitScore(walletAddress, finalScore);
          }
        }, 200);
      }, 100);
    } else {
      console.log('Score not submitted - no wallet connected, score:', gameStateRef.current.score);
    }
    
    onGameOver(gameStateRef.current.score, duration);
  };

  const startGame = (useBonus: boolean = false) => {
    console.log('Starting game function called');
    const state = gameStateRef.current;
    
    // Reset game state
    state.snake = [{ x: 10, y: 10 }];
    state.food = { x: 15, y: 15 };
    state.direction = { x: 1, y: 0 };
    state.nextDirection = { x: 1, y: 0 };
    
    // Apply bonus points if requested and available
    let bonusApplied = 0;
    if (useBonus && hasBonusPoints) {
      const maxBonus = Math.min(1200, bonusPoints); // Cap at 1200 bonus points
      bonusApplied = maxBonus;
      useBonusPoints(maxBonus);
    }
    
    state.score = bonusApplied;
    state.gameSpeed = 200;
    
    setScore(bonusApplied);
    setBonusPointsUsed(bonusApplied);
    setIsGameActive(true);
    setGameStartTime(Date.now());
    console.log('Game active state set to true');

    // Start game loop
    if (gameLoopRef.current) {
      clearInterval(gameLoopRef.current);
    }
    
    gameLoopRef.current = window.setInterval(() => {
      console.log('Game loop tick');
      update();
      draw();
    }, state.gameSpeed);
    console.log('Game loop started with interval:', state.gameSpeed);
  };

  // Input handling
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      // Only handle arrow keys when game is active
      if (!isGameActive) return;

      // Prevent default browser behavior for arrow keys
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.code)) {
        event.preventDefault();
        event.stopPropagation();
        
        console.log('Key pressed:', event.code, 'Game active:', isGameActive);

        const state = gameStateRef.current;
        
        switch (event.code) {
          case 'ArrowUp':
            if (state.direction.y === 0) {
              state.nextDirection = { x: 0, y: -1 };
              console.log('Moving up');
            }
            break;
          case 'ArrowDown':
            if (state.direction.y === 0) {
              state.nextDirection = { x: 0, y: 1 };
              console.log('Moving down');
            }
            break;
          case 'ArrowLeft':
            if (state.direction.x === 0) {
              state.nextDirection = { x: -1, y: 0 };
              console.log('Moving left');
            }
            break;
          case 'ArrowRight':
            if (state.direction.x === 0) {
              state.nextDirection = { x: 1, y: 0 };
              console.log('Moving right');
            }
            break;
        }
      }
    };

    console.log('Adding keydown event listener');
    window.addEventListener('keydown', handleKeyDown, true); // Use capture phase
    return () => {
      console.log('Removing keydown event listener');
      window.removeEventListener('keydown', handleKeyDown, true);
    };
  }, [isGameActive]);

  // Initialize canvas and start game
  useEffect(() => {
    console.log('Canvas initialization effect running');
    const canvas = canvasRef.current;
    if (!canvas) {
      console.log('Canvas ref is null');
      return;
    }

    console.log('Setting canvas dimensions:', GAME_CONFIG.CANVAS_WIDTH, 'x', GAME_CONFIG.CANVAS_HEIGHT);
    canvas.width = GAME_CONFIG.CANVAS_WIDTH;
    canvas.height = GAME_CONFIG.CANVAS_HEIGHT;

    // Draw initial state
    console.log('Drawing initial state');
    draw();
    
    // Show initial snake and food immediately
    const ctx = canvas.getContext('2d');
    if (ctx) {
      const state = gameStateRef.current;
      const cellSize = GAME_CONFIG.GRID_SIZE;
      
      // Clear canvas and draw grid
      ctx.fillStyle = GAME_CONFIG.COLORS.BACKGROUND;
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Draw grid lines
      ctx.strokeStyle = '#333333';
      ctx.lineWidth = 1;
      
      // Vertical lines
      for (let x = 0; x <= canvas.width; x += cellSize) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, canvas.height);
        ctx.stroke();
      }
      
      // Horizontal lines
      for (let y = 0; y <= canvas.height; y += cellSize) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(canvas.width, y);
        ctx.stroke();
      }
      
      // Draw initial snake
      ctx.fillStyle = GAME_CONFIG.COLORS.SNAKE;
      ctx.fillRect(
        state.snake[0].x * cellSize + 1,
        state.snake[0].y * cellSize + 1,
        cellSize - 2,
        cellSize - 2
      );
      
      // Draw initial food
      ctx.fillStyle = GAME_CONFIG.COLORS.FOOD;
      ctx.fillRect(
        state.food.x * cellSize + 1,
        state.food.y * cellSize + 1,
        cellSize - 2,
        cellSize - 2
      );
    }
    
  // Auto-start the game after a short delay
  const timer = setTimeout(() => {
    console.log('Auto-starting game...');
    startGame();
  }, 1000);

    return () => clearTimeout(timer);
  }, []);

          // Expose startGame function
          useEffect(() => {
            (window as unknown as { startSnakeGame: (useBonus: boolean) => void }).startSnakeGame = (useBonus: boolean = false) => {
              console.log('Global startSnakeGame called with useBonus:', useBonus);
              startGame(useBonus);
            };
          }, []);

  return (
    <div className="flex flex-col items-center gap-4">
              <div className="text-center">
                <h2 className="text-2xl font-bold neon-text mb-2">Snake Arena</h2>
              <div className="flex items-center justify-center gap-4 mb-4">
                <p className="text-[#00ff41] font-medium neon-text">Score: {score}</p>
                {bonusPointsUsed > 0 && (
                  <p className="text-[#ff0066] font-medium neon-text">+{bonusPointsUsed} Bonus</p>
                )}
                {isGameActive && (
                  <div className="flex items-center gap-2">
                    <div className="w-2 h-2 bg-[#00ff41] rounded-full animate-pulse neon-glow"></div>
                    <span className="text-[#00ff41] text-sm">Playing</span>
                  </div>
                )}
              </div>
              
      </div>
      
      <canvas
        ref={canvasRef}
        className="border-2 border-[#00ff41] rounded-lg shadow-lg neon-border"
        style={{ 
          touchAction: 'none',
          maxWidth: '100%',
          maxHeight: '60vh',
          outline: 'none'
        }}
        tabIndex={0}
        onFocus={(e) => {
          if (isGameActive) {
            e.target.style.outline = '2px solid #00ff41';
            e.target.style.boxShadow = '0 0 4px #00ff41, inset 0 0 4px rgba(0, 255, 65, 0.1)';
          }
        }}
        onBlur={(e) => {
          e.target.style.outline = 'none';
          e.target.style.boxShadow = 'none';
        }}
      />
      
              {!isGameActive && (
                <div className="text-center">
                  <button
                    onClick={() => startGame(hasBonusPoints)}
                    className="px-6 py-3 bg-gradient-to-r from-[#00ff41] to-[#00ffff] hover:from-[#33ff66] hover:to-[#33ffff] text-black font-bold rounded-lg transition-all duration-200 transform hover:scale-105 neon-glow"
                  >
                    {hasBonusPoints ? `Start Game (+${Math.min(1200, bonusPoints)} Bonus)` : 'Start Game'}
                  </button>
                </div>
              )}
      
      <div className="text-sm text-[#00ff41]/80 text-center max-w-md px-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
          <div>
            <p className="font-medium text-[#00ff41] mb-1 neon-text">🎮 Controls</p>
            <p className="text-xs">Use arrow keys to move</p>
            <p className="text-xs text-[#00ffff]">Click canvas first to focus!</p>
          </div>
          <div>
            <p className="font-medium text-[#00ff41] mb-1 neon-text">🍎 Objective</p>
            <p className="text-xs">Eat red food to grow and score points</p>
            <p className="text-xs text-[#00ff41]/60">Use grid lines to navigate</p>
          </div>
        </div>
        <p className="text-xs text-[#00ff41]/60">
          Game speed increases as you score! • Page scrolling is disabled during gameplay
        </p>
      </div>
    </div>
  );
}
