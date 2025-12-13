import React, { createContext, useContext, useEffect, useState } from 'react';
import { Difficulty, GameSettings, HighScore } from '@/types/game';

interface GameContextType {
  settings: GameSettings;
  updateSettings: (newSettings: Partial<GameSettings>) => void;
  highScores: HighScore[];
  saveHighScore: (score: number, difficulty: Difficulty) => void;
  getDailyHighScore: (difficulty: Difficulty) => number;
}

const defaultSettings: GameSettings = {
  difficulty: 'normal',
  volume: 50,
  timeLimit: 60,
};

const GameContext = createContext<GameContextType | undefined>(undefined);

// Helper to get local date string YYYY-MM-DD
const getLocalDateString = () => {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

export function GameProvider({ children }: { children: React.ReactNode }) {
  const [settings, setSettings] = useState<GameSettings>(() => {
    const saved = localStorage.getItem('gameSettings');
    return saved ? JSON.parse(saved) : defaultSettings;
  });

  const [highScores, setHighScores] = useState<HighScore[]>(() => {
    const saved = localStorage.getItem('highScores');
    return saved ? JSON.parse(saved) : [];
  });

  useEffect(() => {
    localStorage.setItem('gameSettings', JSON.stringify(settings));
  }, [settings]);

  useEffect(() => {
    localStorage.setItem('highScores', JSON.stringify(highScores));
  }, [highScores]);

  const updateSettings = (newSettings: Partial<GameSettings>) => {
    setSettings(prev => ({ ...prev, ...newSettings }));
  };

  const saveHighScore = (score: number, difficulty: Difficulty) => {
    const today = getLocalDateString();
    
    setHighScores(prev => {
      const existingIndex = prev.findIndex(
        h => h.date === today && h.difficulty === difficulty
      );

      if (existingIndex >= 0) {
        if (score > prev[existingIndex].score) {
          const newScores = [...prev];
          newScores[existingIndex] = { date: today, score, difficulty };
          return newScores;
        }
        return prev;
      }

      return [...prev, { date: today, score, difficulty }];
    });
  };

  const getDailyHighScore = (difficulty: Difficulty) => {
    const today = getLocalDateString();
    const record = highScores.find(
      h => h.date === today && h.difficulty === difficulty
    );
    return record ? record.score : 0;
  };

  return (
    <GameContext.Provider
      value={{
        settings,
        updateSettings,
        highScores,
        saveHighScore,
        getDailyHighScore,
      }}
    >
      {children}
    </GameContext.Provider>
  );
}

export function useGame() {
  const context = useContext(GameContext);
  if (context === undefined) {
    throw new Error('useGame must be used within a GameProvider');
  }
  return context;
}
