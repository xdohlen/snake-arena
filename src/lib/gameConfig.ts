// Game configuration constants
export const GAME_CONFIG = {
  // Canvas dimensions
  CANVAS_WIDTH: 800,
  CANVAS_HEIGHT: 600,
  
  // Grid system
  GRID_SIZE: 20,
  
  // Game settings
  GAME_SPEED: 150, // milliseconds
  INITIAL_SNAKE_LENGTH: 3,
  
  // Colors
  COLORS: {
    BACKGROUND: '#0a0a0a',
    SNAKE: '#00ff41',
    FOOD: '#ff0066',
    BORDER: '#00ff41',
  },
  
  // Scoring
  POINTS_PER_FOOD: 10,
  SPEED_INCREASE_FACTOR: 0.95,
  MIN_SPEED: 80,
} as const;

// Game state types
export interface GameState {
  score: number;
  isGameOver: boolean;
  isPaused: boolean;
  gameSpeed: number;
}

export interface Position {
  x: number;
  y: number;
}

export interface GameStats {
  highScore: number;
  gamesPlayed: number;
  totalScore: number;
  bestStreak: number;
}
