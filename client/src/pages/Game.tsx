import { Button } from "@/components/ui/button";
import { useGame } from "@/contexts/GameContext";
import { useSound } from "@/hooks/useSound";
import { DIFFICULTY_SETTINGS, GameItem } from "@/types/game";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, Pause, Play, RotateCcw } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { useLocation } from "wouter";
import { toast } from "sonner";

// Helper to generate random number between min and max
const random = (min: number, max: number) => Math.random() * (max - min) + min;

// Helper to check if two items overlap
const checkOverlap = (item1: GameItem, item2: GameItem) => {
  const dx = item1.x - item2.x;
  const dy = item1.y - item2.y;
  const distance = Math.sqrt(dx * dx + dy * dy);
  // Simple collision check assuming circular items
  // Using 12% as base size unit for overlap check to prevent too much overlap
  return distance < 12; 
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
  const [timeLeft, setTimeLeft] = useState(settings.timeLimit);
  const [targetNumber, setTargetNumber] = useState<number | null>(null);
  const [items, setItems] = useState<GameItem[]>([]);
  
  // Refs for game loop
  const requestRef = useRef<number>(0);
  const startTimeRef = useRef<number>(0);
  const lastTimeRef = useRef<number>(0);
  const lastSpawnTimeRef = useRef<number>(0);
  const lastTargetChangeTimeRef = useRef<number>(0);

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
    const deltaTime = now - lastTimeRef.current;
    lastTimeRef.current = now;

    // Update Timer
    const elapsed = (now - startTimeRef.current) / 1000;
    const newTimeLeft = Math.max(0, settings.timeLimit - elapsed);
    setTimeLeft(newTimeLeft);

    if (newTimeLeft <= 0) {
      endGame();
      return;
    }

    // Target Change Logic
    if (now - lastTargetChangeTimeRef.current > difficultyConfig.targetChangeRate) {
      changeTarget();
      lastTargetChangeTimeRef.current = now;
    }

    requestRef.current = requestAnimationFrame(animate);
  }, [isPlaying, isPaused, isGameOver, settings.timeLimit, difficultyConfig]);

  useEffect(() => {
    if (isPlaying && !isPaused && !isGameOver) {
      lastTimeRef.current = Date.now();
      requestRef.current = requestAnimationFrame(animate);
    }
    return () => cancelAnimationFrame(requestRef.current);
  }, [isPlaying, isPaused, isGameOver, animate]);

  const generateItems = () => {
    const newItems: GameItem[] = [];
    const count = difficultyConfig.itemCount;
    const availableNumbers = Array.from({ length: 30 }, (_, i) => i + 1);

    // Adjust item count based on screen size (simple heuristic)
    // On smaller screens, we might want slightly fewer items or smaller items
    // For now, we rely on CSS/vw units for visual scaling

    for (let i = 0; i < count; i++) {
      let item: GameItem;
      let attempts = 0;
      do {
        const value = availableNumbers[Math.floor(Math.random() * availableNumbers.length)];
        // Size varies between 0.8 and 1.5
        const size = random(0.8, 1.5);
        
        item = {
          id: Math.random().toString(36).substr(2, 9),
          value,
          x: random(10, 90), // Keep away from edges
          y: random(15, 85), // Keep away from HUD
          size,
          rotation: random(-20, 20),
          color: `hsl(${random(0, 360)}, 70%, 60%)`, // Fallback color
          isTarget: false,
        };
        attempts++;
      } while (
        attempts < 100 && 
        newItems.some(existing => checkOverlap(existing, item))
      );
      
      newItems.push(item);
    }
    setItems(newItems);
    
    // Set initial target
    const randomItem = newItems[Math.floor(Math.random() * newItems.length)];
    setTargetNumber(randomItem.value);
    lastTargetChangeTimeRef.current = Date.now();
  };

  const changeTarget = () => {
    if (items.length === 0) return;
    const randomItem = items[Math.floor(Math.random() * items.length)];
    setTargetNumber(randomItem.value);
    
    toast("ターゲット変更！", {
      position: "top-center",
      duration: 1000,
      className: "bg-primary text-primary-foreground font-bold",
    });
  };

  const startGame = () => {
    setIsPlaying(true);
    setIsPaused(false);
    setIsGameOver(false);
    setScore(0);
    setTimeLeft(settings.timeLimit);
    startTimeRef.current = Date.now();
    lastTimeRef.current = Date.now();
    lastTargetChangeTimeRef.current = Date.now();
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
    saveHighScore(score, settings.difficulty);
    playClick(); // Sound for game over
  };

  const handleItemClick = (item: GameItem) => {
    if (isPaused || isGameOver) return;

    if (item.value === targetNumber) {
      // Correct
      playCorrect();
      setScore(prev => prev + difficultyConfig.scoreMultiplier);
      
      // Respawn just this item to keep game dynamic
      const newItem = { ...item, x: random(10, 90), y: random(15, 85), value: Math.floor(random(1, 30)) };
      setItems(prev => prev.map(i => i.id === item.id ? newItem : i));
      
      // Chance to change target on success
      if (Math.random() > 0.7) {
        changeTarget();
      }
    } else {
      // Wrong
      playWrong();
      setScore(prev => Math.max(0, prev - difficultyConfig.penalty));
    }
  };

  const handlePause = () => {
    playClick();
    if (isPaused) {
      // Resuming: adjust start time to account for pause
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
        <AnimatePresence>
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
              onPointerDown={() => handleItemClick(item)} // Use onPointerDown for faster response
              className={`
                absolute transform -translate-x-1/2 -translate-y-1/2
                font-bold select-none cursor-pointer
                transition-all duration-200
                ${item.value === targetNumber 
                  ? 'text-primary drop-shadow-[0_0_15px_rgba(56,189,248,0.5)] hover:drop-shadow-[0_0_25px_rgba(56,189,248,0.8)]' 
                  : 'text-foreground/80 hover:text-foreground'}
              `}
              style={{
                fontSize: 'min(8vw, 8vh)', // Responsive font size
                zIndex: Math.floor(item.size * 10),
                touchAction: 'none', // Prevent default touch actions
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
              className="glass-panel p-8 rounded-2xl space-y-8 text-center max-w-sm w-full mx-4 border-white/10 shadow-2xl"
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

              <div className="flex gap-4 justify-center">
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
