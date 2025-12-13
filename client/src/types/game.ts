export type Difficulty = 'easy' | 'normal' | 'hard' | 'expert';

export interface GameSettings {
  difficulty: Difficulty;
  volume: number; // 0-100
  timeLimit: number; // seconds (30-300)
}

export interface HighScore {
  date: string; // YYYY-MM-DD
  score: number;
  difficulty: Difficulty;
}

export interface GameState {
  isPlaying: boolean;
  isPaused: boolean;
  score: number;
  timeLeft: number;
  targetNumber: number;
  items: GameItem[];
}

export interface GameItem {
  id: string;
  value: number;
  x: number; // percentage 0-100
  y: number; // percentage 0-100
  size: number; // scale factor
  rotation: number; // degrees
  color: string;
  isTarget: boolean;
}

export const DIFFICULTY_SETTINGS = {
  easy: {
    label: 'かんたん',
    itemCount: 10,
    spawnRate: 2000,
    targetChangeRate: 10000,
    scoreMultiplier: 1,
    penalty: 1,
  },
  normal: {
    label: 'ふつう',
    itemCount: 20,
    spawnRate: 1500,
    targetChangeRate: 8000,
    scoreMultiplier: 2,
    penalty: 2,
  },
  hard: {
    label: 'むずかしい',
    itemCount: 30,
    spawnRate: 1000,
    targetChangeRate: 5000,
    scoreMultiplier: 3,
    penalty: 3,
  },
  expert: {
    label: 'げきむず',
    itemCount: 45,
    spawnRate: 800,
    targetChangeRate: 3000,
    scoreMultiplier: 5,
    penalty: 5,
  },
} as const;
