// ============================================================
// Tipos compartilhados — Layout Geometry + Timer Engine
// ============================================================

// ── Layout Geometry ────────────────────────────────
export interface WidgetGeometry {
  x: number;
  y: number;
  w: number;
  h: number;
  visible: boolean;
}

export type WidgetKey = "timer" | "wod_list" | "sponsor" | "alerts_bar";
export type LayoutGeometry = Record<WidgetKey, WidgetGeometry>;

export const WIDGET_LABELS: Record<WidgetKey, string> = {
  timer: "Timer",
  wod_list: "WOD / Blocos",
  sponsor: "Patrocinador",
  alerts_bar: "Barra de Alertas",
};

export const WIDGET_COLORS: Record<WidgetKey, string> = {
  timer: "#22c55e",
  wod_list: "#3b82f6",
  sponsor: "#f59e0b",
  alerts_bar: "#ef4444",
};

export const DEFAULT_LAYOUT: LayoutGeometry = {
  timer:      { x: 30, y: 20, w: 40, h: 35, visible: true },
  wod_list:   { x: 2,  y: 5,  w: 26, h: 85, visible: true },
  sponsor:    { x: 65, y: 70, w: 30, h: 25, visible: true },
  alerts_bar: { x: 10, y: 85, w: 80, h: 12, visible: true },
};

// ── Timer Engine Types ─────────────────────────────
export type TimerType = "FOR_TIME" | "AMRAP" | "EMOM" | "TABATA" | "REST" | "VARIABLE_INTERVAL";
export type Intensity = "WORK" | "REST" | "PREP";
export type Direction = "UP" | "DOWN";

export const PREP_DURATION = 10; // seconds

export interface TimerStep {
  name: string;
  duration_seconds: number;
  intensity: "WORK" | "REST";
  direction: Direction;
}

export interface TimerConfig {
  type: TimerType;
  time_cap_seconds?: number;
  work_seconds?: number;
  rest_seconds?: number;
  rounds?: number;
  steps?: TimerStep[];
}

export const TIMER_TYPE_LABELS: Record<TimerType, string> = {
  FOR_TIME: "For Time",
  AMRAP: "AMRAP",
  EMOM: "EMOM",
  TABATA: "Tabata",
  REST: "Descanso",
  VARIABLE_INTERVAL: "Intervalo Variável",
};

export const TIMER_TYPE_DESCRIPTIONS: Record<TimerType, string> = {
  FOR_TIME: "Cronômetro progressivo (conta pra cima)",
  AMRAP: "Conta regressiva até o Time Cap",
  EMOM: "Ciclos de trabalho por minuto/rounds",
  TABATA: "Intervalado fixo (work/rest)",
  REST: "Descanso simples entre blocos",
  VARIABLE_INTERVAL: "Sequência customizável de steps",
};

export const DEFAULT_TIMER_CONFIGS: Record<TimerType, TimerConfig> = {
  FOR_TIME: { type: "FOR_TIME", time_cap_seconds: 900 },
  AMRAP: { type: "AMRAP", time_cap_seconds: 1200 },
  EMOM: { type: "EMOM", work_seconds: 60, rounds: 10 },
  TABATA: { type: "TABATA", work_seconds: 40, rest_seconds: 20, rounds: 8 },
  REST: { type: "REST", time_cap_seconds: 120 },
  VARIABLE_INTERVAL: {
    type: "VARIABLE_INTERVAL",
    rounds: 3,
    steps: [
      { name: "Trabalho", duration_seconds: 60, intensity: "WORK", direction: "DOWN" },
      { name: "Descanso", duration_seconds: 30, intensity: "REST", direction: "DOWN" },
    ],
  },
};

/** Extrai timer_config com fallback para dados legados */
export function getTimerConfig(block: any): TimerConfig {
  if (block.timer_config && typeof block.timer_config === "object" && block.timer_config.type) {
    return block.timer_config as TimerConfig;
  }
  // Fallback: usa block_type + time_cap_seconds
  return {
    type: (block.block_type || "FOR_TIME") as TimerType,
    time_cap_seconds: block.time_cap_seconds || 900,
  };
}

/** Calcula duração total de um timer_config */
export function getTotalDuration(config: TimerConfig): number {
  switch (config.type) {
    case "FOR_TIME":
    case "AMRAP":
    case "REST":
      return config.time_cap_seconds || 0;
    case "EMOM":
      return (config.work_seconds || 60) * (config.rounds || 1);
    case "TABATA":
      return ((config.work_seconds || 40) + (config.rest_seconds || 20)) * (config.rounds || 1);
    case "VARIABLE_INTERVAL": {
      const stepTotal = (config.steps || []).reduce((sum, s) => sum + s.duration_seconds, 0);
      return stepTotal * (config.rounds || 1);
    }
    default:
      return 0;
  }
}

/** Formata duração em MM:SS */
export function formatDuration(totalDuration: number): string {
  const m = Math.floor(totalDuration / 60);
  const s = totalDuration % 60;
  if (m > 0 && s > 0) return `${m}min ${s}s`;
  if (m > 0) return `${m}min`;
  return `${s}s`;
}

// ── Timer Engine State ─────────────────────────────
export interface TimerEngineState {
  displaySeconds: number;
  formattedTime: string;
  direction: Direction;
  intensity: Intensity;
  currentRound: number;
  totalRounds: number;
  currentStepName: string;
  nextStepName: string;
  totalDuration: number;
  elapsedTotal: number;
  progressPercent: number;
  isFinished: boolean;
  isLastTenSeconds: boolean;
  isTransitionBeep: boolean;
  transitionSecondsLeft: number;
}

// ── Live Session ───────────────────────────────────
export interface LiveSession {
  id: number;
  current_workout_id: string | null;
  active_block_id: string | null;
  timer_status: "STOPPED" | "RUNNING" | "PAUSED";
  timer_start_timestamp: string | null;
  paused_elapsed_seconds: number;
  active_alert_id: string | null;
  alert_triggered_at: string | null;
  layout_geometry: LayoutGeometry | null;
}
