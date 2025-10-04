import { GAME_CONFIG } from './gameConfig';
import { Position, GameState, GameStats } from './gameConfig';

export class SnakeGameLogic {
  private snake: Position[] = [];
  private food: Position | null = null;
  private direction: Position = { x: 1, y: 0 };
  private nextDirection: Position = { x: 1, y: 0 };
  private gameState: GameState;
  private gridWidth: number;
  private gridHeight: number;

  constructor() {
    this.gridWidth = GAME_CONFIG.CANVAS_WIDTH / GAME_CONFIG.GRID_SIZE;
    this.gridHeight = GAME_CONFIG.CANVAS_HEIGHT / GAME_CONFIG.GRID_SIZE;
    
    this.gameState = {
      score: 0,
      isGameOver: false,
      isPaused: false,
      gameSpeed: GAME_CONFIG.GAME_SPEED,
    };

    this.initializeGame();
  }

  private initializeGame() {
    // Initialize snake in the center
    const centerX = Math.floor(this.gridWidth / 2);
    const centerY = Math.floor(this.gridHeight / 2);
    
    this.snake = [];
    for (let i = 0; i < GAME_CONFIG.INITIAL_SNAKE_LENGTH; i++) {
      this.snake.push({
        x: (centerX - i) * GAME_CONFIG.GRID_SIZE,
        y: centerY * GAME_CONFIG.GRID_SIZE,
      });
    }

    this.direction = { x: 1, y: 0 };
    this.nextDirection = { x: 1, y: 0 };
    this.gameState.score = 0;
    this.gameState.isGameOver = false;
    this.gameState.gameSpeed = GAME_CONFIG.GAME_SPEED;
    
    this.generateFood();
  }

  private generateFood(): void {
    let newFood: Position;
    do {
      newFood = {
        x: Math.floor(Math.random() * this.gridWidth) * GAME_CONFIG.GRID_SIZE,
        y: Math.floor(Math.random() * this.gridHeight) * GAME_CONFIG.GRID_SIZE,
      };
    } while (this.snake.some(segment => 
      segment.x === newFood.x && segment.y === newFood.y
    ));

    this.food = newFood;
  }

  public updateDirection(newDirection: Position): void {
    // Prevent reversing into itself
    if (newDirection.x !== -this.direction.x || newDirection.y !== -this.direction.y) {
      this.nextDirection = newDirection;
    }
  }

  public update(): boolean {
    if (this.gameState.isGameOver || this.gameState.isPaused) {
      return false;
    }

    this.direction = { ...this.nextDirection };

    const head = { ...this.snake[0] };
    head.x += this.direction.x * GAME_CONFIG.GRID_SIZE;
    head.y += this.direction.y * GAME_CONFIG.GRID_SIZE;

    // Check wall collision
    if (
      head.x < 0 || 
      head.x >= GAME_CONFIG.CANVAS_WIDTH ||
      head.y < 0 || 
      head.y >= GAME_CONFIG.CANVAS_HEIGHT
    ) {
      this.gameState.isGameOver = true;
      return false;
    }

    // Check self collision
    if (this.snake.some(segment => 
      segment.x === head.x && segment.y === head.y
    )) {
      this.gameState.isGameOver = true;
      return false;
    }

    this.snake.unshift(head);

    // Check food collision
    if (this.food && head.x === this.food.x && head.y === this.food.y) {
      this.gameState.score += GAME_CONFIG.POINTS_PER_FOOD;
      
      // Increase speed
      this.gameState.gameSpeed = Math.max(
        GAME_CONFIG.MIN_SPEED,
        this.gameState.gameSpeed * GAME_CONFIG.SPEED_INCREASE_FACTOR
      );
      
      this.generateFood();
    } else {
      this.snake.pop();
    }

    return true;
  }

  public pauseGame(): void {
    this.gameState.isPaused = !this.gameState.isPaused;
  }

  public resetGame(): void {
    this.initializeGame();
  }

  // Getters
  public getSnake(): Position[] {
    return [...this.snake];
  }

  public getFood(): Position | null {
    return this.food ? { ...this.food } : null;
  }

  public getGameState(): GameState {
    return { ...this.gameState };
  }

  public getScore(): number {
    return this.gameState.score;
  }

  public isGameOver(): boolean {
    return this.gameState.isGameOver;
  }

  public isPaused(): boolean {
    return this.gameState.isPaused;
  }

  public getGameSpeed(): number {
    return this.gameState.gameSpeed;
  }
}

// Game statistics manager
export class GameStatsManager {
  private static STORAGE_KEY = 'snake-arena-stats';

  public static getStats(): GameStats {
    const defaultStats: GameStats = {
      highScore: 0,
      gamesPlayed: 0,
      totalScore: 0,
      bestStreak: 0,
    };

    try {
      const stored = localStorage.getItem(this.STORAGE_KEY);
      return stored ? JSON.parse(stored) : defaultStats;
    } catch {
      return defaultStats;
    }
  }

  public static updateStats(score: number): void {
    const stats = this.getStats();
    
    stats.highScore = Math.max(stats.highScore, score);
    stats.gamesPlayed += 1;
    stats.totalScore += score;

    try {
      localStorage.setItem(this.STORAGE_KEY, JSON.stringify(stats));
    } catch (error) {
      console.error('Failed to save game stats:', error);
    }
  }

  public static resetStats(): void {
    try {
      localStorage.removeItem(this.STORAGE_KEY);
    } catch (error) {
      console.error('Failed to reset game stats:', error);
    }
  }
}
