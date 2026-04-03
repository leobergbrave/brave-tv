"use client";

import { useRef, useEffect, useCallback, useState } from "react";
import { TimerEngineState } from "@/lib/types";

/**
 * Hook que produz bipes sonoros via Web Audio API.
 * - Bipes curtos nos últimos 3s de transição (a cada segundo)
 * - Bipe longo quando chega em 0
 * - Requer ativação por gesto do usuário (browser policy)
 */
export function useBeepSystem(engineState: TimerEngineState) {
  const audioCtxRef = useRef<AudioContext | null>(null);
  const [isAudioUnlocked, setIsAudioUnlocked] = useState(false);
  const lastBeepAtRef = useRef<number>(-1); // Track which second we last beeped at

  // Initialize AudioContext (lazy)
  const getAudioCtx = useCallback((): AudioContext | null => {
    if (audioCtxRef.current) return audioCtxRef.current;
    try {
      audioCtxRef.current = new AudioContext();
      return audioCtxRef.current;
    } catch {
      return null;
    }
  }, []);

  // Unlock audio on user gesture
  const unlockAudio = useCallback(() => {
    const ctx = getAudioCtx();
    if (ctx) {
      // Play a silent buffer to unlock
      const buf = ctx.createBuffer(1, 1, 22050);
      const src = ctx.createBufferSource();
      src.buffer = buf;
      src.connect(ctx.destination);
      src.start(0);
      if (ctx.state === "suspended") {
        ctx.resume();
      }
      setIsAudioUnlocked(true);
    }
  }, [getAudioCtx]);

  // Play a beep tone
  const playBeep = useCallback((durationMs: number = 100, frequency: number = 880) => {
    const ctx = getAudioCtx();
    if (!ctx || ctx.state === "suspended") return;

    const oscillator = ctx.createOscillator();
    const gainNode = ctx.createGain();

    oscillator.type = "square";
    oscillator.frequency.setValueAtTime(frequency, ctx.currentTime);

    gainNode.gain.setValueAtTime(0.3, ctx.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + durationMs / 1000);

    oscillator.connect(gainNode);
    gainNode.connect(ctx.destination);

    oscillator.start(ctx.currentTime);
    oscillator.stop(ctx.currentTime + durationMs / 1000);
  }, [getAudioCtx]);

  // React to timer state changes for beeps
  useEffect(() => {
    if (!isAudioUnlocked) return;

    const { isTransitionBeep, transitionSecondsLeft, isFinished } = engineState;

    // Beep on finish (long beep)
    if (isFinished && lastBeepAtRef.current !== -999) {
      playBeep(500, 660);
      lastBeepAtRef.current = -999;
      return;
    }

    // Short beeps at 3, 2, 1 seconds before transition
    if (isTransitionBeep && transitionSecondsLeft > 0 && transitionSecondsLeft <= 3) {
      // Only beep once per second value
      if (lastBeepAtRef.current !== transitionSecondsLeft) {
        lastBeepAtRef.current = transitionSecondsLeft;
        if (transitionSecondsLeft === 1) {
          // Slightly longer beep at 1
          playBeep(200, 1100);
        } else {
          playBeep(100, 880);
        }
      }
    }

    // Reset tracker when not in beep zone
    if (!isTransitionBeep && !isFinished) {
      lastBeepAtRef.current = -1;
    }
  }, [
    engineState.isTransitionBeep,
    engineState.transitionSecondsLeft,
    engineState.isFinished,
    isAudioUnlocked,
    playBeep,
    engineState,
  ]);

  // Cleanup
  useEffect(() => {
    return () => {
      if (audioCtxRef.current) {
        audioCtxRef.current.close();
        audioCtxRef.current = null;
      }
    };
  }, []);

  return {
    isAudioUnlocked,
    unlockAudio,
  };
}
