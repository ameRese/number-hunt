import { Button } from "@/components/ui/button";
import { useGame } from "@/contexts/GameContext";
import { useSound } from "@/hooks/useSound";
import { DIFFICULTY_SETTINGS, GameItem } from "@/types/game";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, Pause, Play, RotateCcw } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { useLocation } from "wouter";

// Helper to generate random number between min and max
const random = (min: number, max: number) => Math.random() * (max - min) + min;

// Helper to check if two items overlap
const checkOverlap = (item1: Partial<GameItem>, item2: Partial<GameItem>) => {
  if (item1.x === undefined || item1.y === undefined || item2.x === undefined || item2.y === undefined) return false;
  
  // Convert percentage coordinates to approximate aspect ratio corrected distance
  // Assuming roughly 16:9 or similar landscape, but we want a safe buffer
  // x is vw, y is vh. 
  
  const dx = item1.x - item2.x;
  const dy = (item1.y - item2.y) * (window.innerHeight / window.innerWidth); // Aspect ratio correction
  
  const distance = Math.sqrt(dx * dx + dy * dy);
  
  // Base size is roughly 8vw. We want to avoid overlap.
  // Distance should be at least item size + padding.
  // Let's say 10vw is a safe distance for 8vw items to allow some density but avoid total overlap.
  return distance < 10; 
};

export default function Game() {
  const { settings, saveHighScore } = useGame();
  const [, setLocation] = useLocation();
  const { playClick, playCorrect, playWrong } = useSound();
  
  // Game State
  const [isPlaying, setIsPlaying] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [isGameOver, setIsGameOver] = useState(false);
  const [score, setScore] = useState(0);
  const scoreRef = useRef(0); // Ref to access latest score in game loop
  const [timeLeft, setTimeLeft] = useState(settings.timeLimit);
  const [targetNumber, setTargetNumber] = useState<number | null>(null);
  const [items, setItems] = useState<GameItem[]>([]);
  
  // Refs for game loop
  const requestRef = useRef<number>(0);
  const startTimeRef = useRef<number>(0);
  const lastTimeRef = useRef<number>(0);

  const difficultyConfig = DIFFICULTY_SETTINGS[settings.difficulty];

  // Initialize Game
  useEffect(() => {
    startGame();
    return () => stopGame();
  }, []);

  // Game Loop
  const animate = useCallback((time: number) => {
    if (!isPlaying || isPaused || isGameOver) return;

    const now = Date.now();
    lastTimeRef.current = now;

    // Update Timer
    const elapsed = (now - startTimeRef.current) / 1000;
    const newTimeLeft = Math.max(0, settings.timeLimit - elapsed);
    setTimeLeft(newTimeLeft);

    if (newTimeLeft <= 0) {
      endGame();
      return;
    }

    requestRef.current = requestAnimationFrame(animate);
  }, [isPlaying, isPaused, isGameOver, settings.timeLimit]);

  useEffect(() => {
    if (isPlaying && !isPaused && !isGameOver) {
      lastTimeRef.current = Date.now();
      requestRef.current = requestAnimationFrame(animate);
    }
    return () => cancelAnimationFrame(requestRef.current);
  }, [isPlaying, isPaused, isGameOver, animate]);

  const generateItems = (targetVal?: number) => {
    const newItems: GameItem[] = [];
    const count = difficultyConfig.itemCount;
    const availableNumbers = Array.from({ length: 30 }, (_, i) => i + 1);

    // Determine target first
    const newTarget = targetVal ?? availableNumbers[Math.floor(Math.random() * availableNumbers.length)];
    setTargetNumber(newTarget);

    // Generate items
    // Ensure exactly ONE item is the target
    // The rest are distractors (different numbers)
    
    // 1. Create Target Item
    const targetItem: GameItem = {
      id: Math.random().toString(36).substr(2, 9),
      value: newTarget,
      x: 0, y: 0, // Will set later
      size: count > 30 ? random(0.6, 1.0) : random(0.8, 1.5),
      rotation: random(-20, 20),
      color: getRandomColor(),
      isTarget: true,
    };

    // 2. Create Distractors
    const distractors: GameItem[] = [];
    for (let i = 0; i < count - 1; i++) {
      let val;
      do {
        val = availableNumbers[Math.floor(Math.random() * availableNumbers.length)];
      } while (val === newTarget); // Ensure distractor is not target

      distractors.push({
        id: Math.random().toString(36).substr(2, 9),
        value: val,
        x: 0, y: 0, // Will set later
        size: count > 30 ? random(0.6, 1.0) : random(0.8, 1.5),
        rotation: random(-20, 20),
        color: getRandomColor(),
        isTarget: false,
      });
    }

    // 3. Position all items without overlap
    const allItems = [targetItem, ...distractors];
    
    const positionedItems: GameItem[] = [];
    
    // Shuffle the order we try to place them so target isn't always first checked
    const itemsToPlace = allItems.sort(() => Math.random() - 0.5);

    // Safe area margins (in percentage) to prevent items from being cut off or hidden by HUD
    const MARGIN_X = 5; // Left/Right margin (expanded)
    const MARGIN_Y_TOP = 10; // Top margin (further expanded to use upper space)
    const MARGIN_Y_BOTTOM = 5; // Bottom margin (expanded)

    for (const item of itemsToPlace) {
      let attempts = 0;
      let placed = false;
      while (attempts < 500 && !placed) { // Increased attempts
        item.x = random(MARGIN_X, 100 - MARGIN_X);
        item.y = random(MARGIN_Y_TOP, 100 - MARGIN_Y_BOTTOM);
        
        const overlap = positionedItems.some(existing => checkOverlap(existing, item));
        if (!overlap) {
          positionedItems.push(item);
          placed = true;
        }
        attempts++;
      }
      // If we couldn't place it, we skip it. 
      // CRITICAL: If the skipped item was the TARGET, we must force place it or swap it.
      if (!placed && item.isTarget) {
        // Force place target by replacing a random existing item if necessary, or just place it on top (less bad than missing)
        // Better strategy: Swap with the first placed item
        if (positionedItems.length > 0) {
            const swapIndex = Math.floor(Math.random() * positionedItems.length);
            const swapItem = positionedItems[swapIndex];
            item.x = swapItem.x;
            item.y = swapItem.y;
            positionedItems[swapIndex] = item; // Replace distractor with target
        } else {
            // Fallback if nothing placed (unlikely)
            item.x = 50;
            item.y = 50;
            positionedItems.push(item);
        }
      }
    }

    // Double check: Ensure target is in the final list
    const hasTarget = positionedItems.some(i => i.isTarget);
    if (!hasTarget) {
        // This should be covered by the logic above, but as a failsafe:
        // Replace the last item with target
        if (positionedItems.length > 0) {
            const lastItem = positionedItems[positionedItems.length - 1];
            targetItem.x = lastItem.x;
            targetItem.y = lastItem.y;
            positionedItems[positionedItems.length - 1] = targetItem;
        } else {
             targetItem.x = 50;
             targetItem.y = 50;
             positionedItems.push(targetItem);
        }
    }

    setItems(positionedItems);
  };

  const getRandomColor = () => {
    // Return a random hue for HSL to keep it simple and colorful like the reference image
    // BUT consistent with the dark theme.
    // High brightness, high saturation to stand out against dark background.
    return `hsl(${random(0, 360)}, 80%, 70%)`;
  };

  const startGame = () => {
    setIsPlaying(true);
    setIsPaused(false);
    setIsGameOver(false);
    setScore(0);
    scoreRef.current = 0;
    setTimeLeft(settings.timeLimit);
    startTimeRef.current = Date.now();
    lastTimeRef.current = Date.now();
    generateItems();
  };

  const stopGame = () => {
    setIsPlaying(false);
    if (requestRef.current) {
      cancelAnimationFrame(requestRef.current);
    }
  };

  const endGame = () => {
    setIsGameOver(true);
    stopGame();
    saveHighScore(scoreRef.current, settings.difficulty);
    playClick();
  };

  const handleItemClick = (item: GameItem) => {
    if (isPaused || isGameOver) return;

    if (item.value === targetNumber) {
      // Correct
      playCorrect();
      setScore(prev => {
        const newScore = prev + difficultyConfig.scoreMultiplier;
        scoreRef.current = newScore;
        return newScore;
      });
      
      // Regenerate ALL items with a NEW target
      // This ensures the board refreshes and user has to search again
      generateItems(); 
      
    } else {
      // Wrong
      playWrong();
      setScore(prev => {
        const newScore = Math.max(0, prev - difficultyConfig.penalty);
        scoreRef.current = newScore;
        return newScore;
      });
    }
  };

  const handlePause = () => {
    playClick();
    if (isPaused) {
      const now = Date.now();
      const pauseDuration = now - lastTimeRef.current;
      startTimeRef.current += pauseDuration;
      lastTimeRef.current = now;
    }
    setIsPaused(!isPaused);
  };

  const handleExit = () => {
    playClick();
    stopGame();
    setLocation("/");
  };

  const handleRestart = () => {
    playClick();
    startGame();
  };

  return (
    <div className="fixed inset-0 bg-background overflow-hidden touch-none select-none font-sans">
      {/* HUD Layer */}
      <div className="absolute inset-x-0 top-0 p-4 z-50 flex justify-between items-start pointer-events-none">
        {/* Left: Target & Score */}
        <div className="flex gap-4 pointer-events-auto">
          <Button
            variant="ghost"
            size="icon"
            onClick={handleExit}
            className="rounded-full bg-white/5 hover:bg-white/10 backdrop-blur-md border border-white/10"
          >
            <ArrowLeft className="w-6 h-6" />
          </Button>
          
          <div className="glass px-6 py-2 rounded-full flex items-center gap-4">
            <div className="flex flex-col items-center">
              <span className="text-xs text-muted-foreground uppercase tracking-wider">Target</span>
              <motion.span 
                key={targetNumber}
                initial={{ scale: 1.5, color: "var(--primary)" }}
                animate={{ scale: 1, color: "var(--primary)" }}
                className="text-3xl font-bold tabular-nums"
              >
                {targetNumber ?? "?"}
              </motion.span>
            </div>
            <div className="w-px h-8 bg-white/10" />
            <div className="flex flex-col items-center">
              <span className="text-xs text-muted-foreground uppercase tracking-wider">Score</span>
              <motion.span 
                key={score}
                initial={{ scale: 1.2 }}
                animate={{ scale: 1 }}
                className="text-2xl font-bold text-foreground tabular-nums"
              >
                {score}
              </motion.span>
            </div>
          </div>
        </div>

        {/* Right: Timer & Controls */}
        <div className="flex gap-4 pointer-events-auto">
          <div className={`glass px-6 py-2 rounded-full flex flex-col items-center min-w-[100px] transition-colors duration-300 ${
            timeLeft <= 10 ? "bg-destructive/20 border-destructive/50" : ""
          }`}>
            <span className="text-xs text-muted-foreground uppercase tracking-wider">Time</span>
            <span className={`text-2xl font-bold tabular-nums ${
              timeLeft <= 10 ? "text-destructive" : "text-foreground"
            }`}>
              {Math.ceil(timeLeft)}
            </span>
          </div>

          <Button
            variant="ghost"
            size="icon"
            onClick={handlePause}
            className="rounded-full bg-white/5 hover:bg-white/10 backdrop-blur-md border border-white/10"
          >
            {isPaused ? <Play className="w-6 h-6" /> : <Pause className="w-6 h-6" />}
          </Button>
        </div>
      </div>

      {/* Game Area */}
      <div className="absolute inset-0 z-0">
        <AnimatePresence mode="popLayout">
          {items.map((item) => (
            <motion.button
              key={item.id}
              initial={{ scale: 0, opacity: 0 }}
              animate={{ 
                scale: item.size, 
                opacity: 1,
                x: `${item.x}vw`, 
                y: `${item.y}vh`,
                rotate: item.rotation
              }}
              exit={{ scale: 0, opacity: 0 }}
              whileTap={{ scale: item.size * 0.9 }}
              onPointerDown={() => handleItemClick(item)}
              className={`
                absolute transform -translate-x-1/2 -translate-y-1/2
                font-bold select-none cursor-pointer
                transition-all duration-200
                hover:brightness-125
              `}
              style={{
                fontSize: 'min(8vw, 8vh)',
                zIndex: Math.floor(item.size * 10),
                touchAction: 'none',
                color: item.color, // Random color for everyone
                textShadow: '0 4px 12px rgba(0,0,0,0.5)' // Better visibility
              }}
            >
              {item.value}
            </motion.button>
          ))}
        </AnimatePresence>
      </div>

      {/* Pause Overlay */}
      <AnimatePresence>
        {isPaused && !isGameOver && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 z-50 bg-background/80 backdrop-blur-sm flex items-center justify-center"
          >
            <div className="glass-panel p-8 rounded-2xl space-y-6 text-center max-w-sm w-full mx-4 border-white/10">
              <h2 className="text-3xl font-bold text-foreground">Paused</h2>
              <div className="flex gap-4 justify-center">
                <Button
                  size="lg"
                  onClick={handlePause}
                  className="w-full text-lg font-bold shadow-lg shadow-primary/20"
                >
                  <Play className="w-5 h-5 mr-2 fill-current" />
                  再開
                </Button>
                <Button
                  size="lg"
                  variant="secondary"
                  onClick={handleExit}
                  className="w-full text-lg font-bold bg-white/10 hover:bg-white/20"
                >
                  <ArrowLeft className="w-5 h-5 mr-2" />
                  終了
                </Button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Game Over Overlay */}
      <AnimatePresence>
        {isGameOver && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="absolute inset-0 z-50 bg-background/90 backdrop-blur-md flex items-center justify-center"
          >
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="glass-panel p-8 rounded-2xl space-y-8 text-center max-w-sm w-full mx-4 border-white/10 shadow-2xl relative z-[100]"
            >
              <div className="space-y-2">
                <h2 className="text-4xl font-bold text-foreground">Time Up!</h2>
                <p className="text-muted-foreground">ゲーム終了</p>
              </div>
              
              <div className="py-8 space-y-2">
                <div className="text-sm text-muted-foreground uppercase tracking-widest">Final Score</div>
                <div className="text-6xl font-bold text-primary drop-shadow-[0_0_30px_rgba(56,189,248,0.4)]">
                  {score}
                </div>
              </div>

              <div className="flex flex-col gap-4 justify-center w-full">
                <Button
                  size="lg"
                  onClick={handleRestart}
                  className="w-full text-lg font-bold shadow-lg shadow-primary/20"
                >
                  <RotateCcw className="w-5 h-5 mr-2" />
                  もう一度
                </Button>
                <Button
                  size="lg"
                  variant="secondary"
                  onClick={handleExit}
                  className="w-full text-lg font-bold bg-white/10 hover:bg-white/20"
                >
                  <ArrowLeft className="w-5 h-5 mr-2" />
                  ホームへ
                </Button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
