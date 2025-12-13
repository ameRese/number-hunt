import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useGame } from "@/contexts/GameContext";
import { DIFFICULTY_SETTINGS, Difficulty } from "@/types/game";
import { motion } from "framer-motion";
import { Play, Settings, Trophy, Volume2 } from "lucide-react";
import { useState } from "react";
import { useLocation } from "wouter";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";

export default function Home() {
  const { settings, updateSettings, getDailyHighScore } = useGame();
  const [, setLocation] = useLocation();
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);

  const handleStart = () => {
    setLocation("/game");
  };

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1,
      },
    },
  };

  const itemVariants = {
    hidden: { y: 20, opacity: 0 },
    visible: {
      y: 0,
      opacity: 1,
      transition: {
        type: "spring",
        stiffness: 300,
        damping: 24,
      } as any,
    },
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-4 relative overflow-hidden">
      {/* Background Elements */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-[-20%] left-[-10%] w-[50%] h-[50%] bg-primary/10 rounded-full blur-[100px]" />
        <div className="absolute bottom-[-20%] right-[-10%] w-[50%] h-[50%] bg-secondary/10 rounded-full blur-[100px]" />
      </div>

      <motion.div
        variants={containerVariants}
        initial="hidden"
        animate="visible"
        className="w-full max-w-md z-10 space-y-8"
      >
        {/* Header */}
        <motion.div variants={itemVariants} className="text-center space-y-2">
          <h1 className="text-4xl md:text-5xl font-bold tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-primary to-accent">
            Attention Rehab
          </h1>
          <p className="text-muted-foreground text-lg">
            注意機能リハビリテーション
          </p>
        </motion.div>

        {/* Main Card */}
        <motion.div variants={itemVariants}>
          <Card className="glass-panel p-6 space-y-6 border-white/10">
            {/* Difficulty Selection */}
            <div className="space-y-4">
              <Label className="text-lg font-medium text-foreground/90">
                難易度を選択
              </Label>
              <div className="grid grid-cols-2 gap-3">
                {(Object.keys(DIFFICULTY_SETTINGS) as Difficulty[]).map((diff) => (
                  <button
                    key={diff}
                    onClick={() => updateSettings({ difficulty: diff })}
                    className={`
                      relative p-4 rounded-xl border transition-all duration-200
                      flex flex-col items-center justify-center gap-2
                      ${
                        settings.difficulty === diff
                          ? "bg-primary/20 border-primary shadow-[0_0_20px_rgba(56,189,248,0.2)]"
                          : "bg-white/5 border-white/10 hover:bg-white/10 hover:border-white/20"
                      }
                    `}
                  >
                    <span className={`font-bold text-lg ${
                      settings.difficulty === diff ? "text-primary" : "text-foreground"
                    }`}>
                      {DIFFICULTY_SETTINGS[diff].label}
                    </span>
                    <div className="flex items-center gap-1 text-xs text-muted-foreground">
                      <Trophy className="w-3 h-3" />
                      <span>{getDailyHighScore(diff) || 0}</span>
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {/* Start Button */}
            <Button
              onClick={handleStart}
              className="w-full h-16 text-xl font-bold rounded-xl shadow-lg shadow-primary/20 hover:shadow-primary/40 transition-all duration-300"
              size="lg"
            >
              <Play className="w-6 h-6 mr-2 fill-current" />
              ゲームスタート
            </Button>
          </Card>
        </motion.div>

        {/* Settings Button */}
        <motion.div variants={itemVariants} className="flex justify-center">
          <Dialog open={isSettingsOpen} onOpenChange={setIsSettingsOpen}>
            <DialogTrigger asChild>
              <Button
                variant="ghost"
                className="text-muted-foreground hover:text-foreground hover:bg-white/5"
              >
                <Settings className="w-5 h-5 mr-2" />
                設定
              </Button>
            </DialogTrigger>
            <DialogContent className="glass-panel border-white/10 sm:max-w-[425px]">
              <DialogHeader>
                <DialogTitle>ゲーム設定</DialogTitle>
              </DialogHeader>
              <div className="space-y-6 py-4">
                {/* Time Limit */}
                <div className="space-y-4">
                  <div className="flex justify-between items-center">
                    <Label>制限時間</Label>
                    <span className="text-sm font-mono text-primary">
                      {settings.timeLimit}秒
                    </span>
                  </div>
                  <Slider
                    value={[settings.timeLimit]}
                    onValueChange={([value]) => updateSettings({ timeLimit: value })}
                    min={30}
                    max={300}
                    step={30}
                    className="py-4"
                  />
                </div>

                {/* Volume */}
                <div className="space-y-4">
                  <div className="flex justify-between items-center">
                    <Label className="flex items-center gap-2">
                      <Volume2 className="w-4 h-4" />
                      音量
                    </Label>
                    <span className="text-sm font-mono text-primary">
                      {settings.volume}%
                    </span>
                  </div>
                  <Slider
                    value={[settings.volume]}
                    onValueChange={([value]) => updateSettings({ volume: value })}
                    min={0}
                    max={100}
                    step={10}
                    className="py-4"
                  />
                </div>
              </div>
            </DialogContent>
          </Dialog>
        </motion.div>

        {/* Version Info */}
        <motion.div variants={itemVariants} className="text-center">
          <span className="text-xs text-white/20 font-mono">v1.0.1</span>
        </motion.div>
      </motion.div>
    </div>
  );
}
