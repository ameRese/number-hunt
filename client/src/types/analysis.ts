export interface GameLog {
  timestamp: number;
  type: 'correct' | 'wrong';
  targetValue: number;
  clickedValue: number;
  reactionTime: number; // seconds
  score: number;
}

export interface GameAnalysis {
  totalCorrect: number;
  totalWrong: number;
  accuracy: number; // 0-100%
  averageReactionTime: number; // seconds
  scoreHistory: { time: number; score: number }[];
}
