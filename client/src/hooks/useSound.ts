import { useCallback, useRef } from 'react';
import { useGame } from '@/contexts/GameContext';

// 音声ファイルのパス（後で実際のファイルを用意する必要があります）
// 今回はWeb Audio APIでシンセサイズ音を生成する簡易実装にします
// これにより外部ファイル依存を減らし、即座に音が出るようにします

export function useSound() {
  const { settings } = useGame();
  const audioContextRef = useRef<AudioContext | null>(null);

  const initAudioContext = useCallback(() => {
    if (!audioContextRef.current) {
      audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
    }
    if (audioContextRef.current.state === 'suspended') {
      audioContextRef.current.resume();
    }
  }, []);

  const playTone = useCallback((frequency: number, type: OscillatorType, duration: number, volumeScale: number = 1.0) => {
    if (settings.volume === 0) return;
    
    initAudioContext();
    const ctx = audioContextRef.current!;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(frequency, ctx.currentTime);
    
    // 音量調整 (0.0 - 0.5) * volumeScale
    const volume = (settings.volume / 100) * 0.5 * volumeScale;
    
    gain.gain.setValueAtTime(volume, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start();
    osc.stop(ctx.currentTime + duration);
  }, [settings.volume, initAudioContext]);

  const playCorrect = useCallback(() => {
    // ピンポン（高めの2音）
    playTone(880, 'sine', 0.1); // A5
    setTimeout(() => playTone(1760, 'sine', 0.2), 100); // A6
  }, [playTone]);

  const playWrong = useCallback(() => {
    // ブブー（低めの矩形波） - 音量を半分に
    playTone(150, 'sawtooth', 0.3, 0.5);
  }, [playTone]);

  const playClick = useCallback(() => {
    // カチッ（短く高い音）
    playTone(2000, 'sine', 0.05);
  }, [playTone]);

  return {
    playCorrect,
    playWrong,
    playClick,
  };
}
