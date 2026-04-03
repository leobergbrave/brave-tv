"use client";

import { useMemo } from "react";
import {
  TimerConfig,
  TimerEngineState,
  Intensity,
  Direction,
  PREP_DURATION,
  getTotalDuration,
} from "@/lib/types";

const fmt = (s: number): string => {
  const abs = Math.max(0, Math.round(s));
  const m = Math.floor(abs / 60).toString().padStart(2, "0");
  const sec = (abs % 60).toString().padStart(2, "0");
  return `${m}:${sec}`;
};

/**
 * Motor de cronômetro universal.
 * Recebe rawElapsed (segundos absolutos desde o Play) e o timerConfig do bloco.
 * Retorna todo o estado derivado para a UI.
 */
export function computeTimerState(
  rawElapsed: number,
  config: TimerConfig | null,
  isRunning: boolean
): TimerEngineState {
  const empty: TimerEngineState = {
    displaySeconds: 0,
    formattedTime: "00:00",
    direction: "DOWN",
    intensity: "PREP",
    currentRound: 0,
    totalRounds: 0,
    currentStepName: "",
    nextStepName: "",
    totalDuration: 0,
    elapsedTotal: 0,
    progressPercent: 0,
    isFinished: false,
    isLastTenSeconds: false,
    isTransitionBeep: false,
    transitionSecondsLeft: 0,
  };

  if (!config) return empty;

  const totalDuration = getTotalDuration(config);
  const totalWithPrep = totalDuration + PREP_DURATION;

  // ── PREP Phase (primeiros 10s) ──────────────────
  if (rawElapsed < PREP_DURATION) {
    const prepLeft = PREP_DURATION - rawElapsed;
    const isBeep = prepLeft <= 3 && prepLeft > 0;
    return {
      ...empty,
      displaySeconds: Math.ceil(prepLeft),
      formattedTime: fmt(prepLeft),
      direction: "DOWN",
      intensity: "PREP",
      totalDuration,
      elapsedTotal: 0,
      progressPercent: 0,
      isTransitionBeep: isBeep && isRunning,
      transitionSecondsLeft: Math.ceil(prepLeft),
    };
  }

  // ── Actual elapsed (após prep) ──────────────────
  const actual = rawElapsed - PREP_DURATION;
  const finished = actual >= totalDuration;
  const clampedActual = Math.min(actual, totalDuration);
  const progress = totalDuration > 0 ? (clampedActual / totalDuration) * 100 : 100;

  switch (config.type) {
    // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
    case "FOR_TIME": {
      const cap = config.time_cap_seconds || 0;
      const display = Math.min(actual, cap);
      return {
        ...empty,
        displaySeconds: Math.floor(display),
        formattedTime: fmt(display),
        direction: "UP",
        intensity: "WORK",
        totalDuration,
        elapsedTotal: clampedActual,
        progressPercent: progress,
        isFinished: finished,
        isLastTenSeconds: false,
        currentStepName: "For Time",
      };
    }

    // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
    case "AMRAP": {
      const cap = config.time_cap_seconds || 0;
      const remaining = Math.max(0, cap - actual);
      return {
        ...empty,
        displaySeconds: Math.ceil(remaining),
        formattedTime: fmt(remaining),
        direction: "DOWN",
        intensity: "WORK",
        totalDuration,
        elapsedTotal: clampedActual,
        progressPercent: progress,
        isFinished: finished,
        isLastTenSeconds: remaining <= 10 && remaining > 0 && !finished,
        isTransitionBeep: remaining <= 3 && remaining > 0 && isRunning && !finished,
        transitionSecondsLeft: Math.ceil(remaining),
        currentStepName: "AMRAP",
      };
    }

    // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
    case "REST": {
      const cap = config.time_cap_seconds || 0;
      const remaining = Math.max(0, cap - actual);
      return {
        ...empty,
        displaySeconds: Math.ceil(remaining),
        formattedTime: fmt(remaining),
        direction: "DOWN",
        intensity: "REST",
        totalDuration,
        elapsedTotal: clampedActual,
        progressPercent: progress,
        isFinished: finished,
        isLastTenSeconds: remaining <= 10 && remaining > 0 && !finished,
        isTransitionBeep: remaining <= 3 && remaining > 0 && isRunning && !finished,
        transitionSecondsLeft: Math.ceil(remaining),
        currentStepName: "Descanso",
      };
    }

    // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
    case "EMOM": {
      const workSec = config.work_seconds || 60;
      const rounds = config.rounds || 1;
      if (finished) {
        return {
          ...empty,
          displaySeconds: 0,
          formattedTime: "00:00",
          direction: "DOWN",
          intensity: "WORK",
          currentRound: rounds,
          totalRounds: rounds,
          totalDuration,
          elapsedTotal: totalDuration,
          progressPercent: 100,
          isFinished: true,
          currentStepName: "EMOM",
        };
      }
      const currentRound = Math.min(Math.floor(actual / workSec) + 1, rounds);
      const secInRound = actual % workSec;
      const remaining = workSec - secInRound;
      const nextRound = currentRound < rounds ? `Round ${currentRound + 1}` : "Fim";
      return {
        ...empty,
        displaySeconds: Math.ceil(remaining),
        formattedTime: fmt(remaining),
        direction: "DOWN",
        intensity: "WORK",
        currentRound,
        totalRounds: rounds,
        totalDuration,
        elapsedTotal: clampedActual,
        progressPercent: progress,
        isFinished: false,
        isLastTenSeconds: remaining <= 10 && remaining > 0,
        isTransitionBeep: remaining <= 3 && remaining > 0 && isRunning,
        transitionSecondsLeft: Math.ceil(remaining),
        currentStepName: "EMOM",
        nextStepName: nextRound,
      };
    }

    // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
    case "TABATA": {
      const work = config.work_seconds || 40;
      const rest = config.rest_seconds || 20;
      const rounds = config.rounds || 1;
      const cycle = work + rest;

      if (finished) {
        return {
          ...empty,
          displaySeconds: 0,
          formattedTime: "00:00",
          direction: "DOWN",
          intensity: "REST",
          currentRound: rounds,
          totalRounds: rounds,
          totalDuration,
          elapsedTotal: totalDuration,
          progressPercent: 100,
          isFinished: true,
          currentStepName: "Tabata",
        };
      }

      const currentRound = Math.min(Math.floor(actual / cycle) + 1, rounds);
      const secInCycle = actual % cycle;
      let intensity: Intensity;
      let remaining: number;
      let stepName: string;
      let nextName: string;

      if (secInCycle < work) {
        intensity = "WORK";
        remaining = work - secInCycle;
        stepName = "WORK";
        nextName = "REST";
      } else {
        intensity = "REST";
        remaining = rest - (secInCycle - work);
        stepName = "REST";
        nextName = currentRound < rounds ? `WORK (Round ${currentRound + 1})` : "Fim";
      }

      return {
        ...empty,
        displaySeconds: Math.ceil(remaining),
        formattedTime: fmt(remaining),
        direction: "DOWN",
        intensity,
        currentRound,
        totalRounds: rounds,
        totalDuration,
        elapsedTotal: clampedActual,
        progressPercent: progress,
        isFinished: false,
        isLastTenSeconds: remaining <= 10 && remaining > 0,
        isTransitionBeep: remaining <= 3 && remaining > 0 && isRunning,
        transitionSecondsLeft: Math.ceil(remaining),
        currentStepName: stepName,
        nextStepName: nextName,
      };
    }

    // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
    case "VARIABLE_INTERVAL": {
      const steps = config.steps || [];
      const rounds = config.rounds || 1;

      if (steps.length === 0 || finished) {
        return {
          ...empty,
          displaySeconds: 0,
          formattedTime: "00:00",
          direction: "DOWN",
          intensity: "WORK",
          currentRound: rounds,
          totalRounds: rounds,
          totalDuration,
          elapsedTotal: totalDuration,
          progressPercent: 100,
          isFinished: true,
          currentStepName: "Fim",
        };
      }

      const singleRoundDuration = steps.reduce((sum, s) => sum + s.duration_seconds, 0);
      const currentRound = Math.min(Math.floor(actual / singleRoundDuration) + 1, rounds);
      const secInRound = actual % singleRoundDuration;

      // Find current step
      let accumulated = 0;
      let currentStepIdx = 0;
      for (let i = 0; i < steps.length; i++) {
        if (secInRound < accumulated + steps[i].duration_seconds) {
          currentStepIdx = i;
          break;
        }
        accumulated += steps[i].duration_seconds;
        if (i === steps.length - 1) currentStepIdx = i;
      }

      const step = steps[currentStepIdx];
      const secInStep = secInRound - accumulated;
      const remaining = step.duration_seconds - secInStep;

      // Next step name
      let nextName = "";
      if (currentStepIdx < steps.length - 1) {
        nextName = steps[currentStepIdx + 1].name;
      } else if (currentRound < rounds) {
        nextName = `${steps[0].name} (Round ${currentRound + 1})`;
      } else {
        nextName = "Fim";
      }

      const display = step.direction === "UP" ? secInStep : remaining;

      return {
        ...empty,
        displaySeconds: Math.ceil(display),
        formattedTime: fmt(display),
        direction: step.direction,
        intensity: step.intensity,
        currentRound,
        totalRounds: rounds,
        totalDuration,
        elapsedTotal: clampedActual,
        progressPercent: progress,
        isFinished: false,
        isLastTenSeconds: remaining <= 10 && remaining > 0,
        isTransitionBeep: remaining <= 3 && remaining > 0 && isRunning,
        transitionSecondsLeft: Math.ceil(remaining),
        currentStepName: step.name,
        nextStepName: nextName,
      };
    }

    default:
      return empty;
  }
}

/**
 * Hook que usa o computeTimerState para produzir estado reativo.
 * Chamado pelo TV e pelo Coach.
 */
export function useTimerEngine(
  rawElapsedSeconds: number,
  timerConfig: TimerConfig | null,
  isRunning: boolean
): TimerEngineState {
  return useMemo(
    () => computeTimerState(rawElapsedSeconds, timerConfig, isRunning),
    [rawElapsedSeconds, timerConfig, isRunning]
  );
}
