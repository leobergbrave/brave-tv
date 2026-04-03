"use client";

import {
  Smartphone,
  Play,
  Pause,
  Square,
  Megaphone,
  FolderKanban,
  LayoutDashboard,
  Volume2,
  VolumeX,
} from "lucide-react";
import Link from "next/link";
import { useLiveSession } from "@/hooks/useLiveSession";
import { useTimerEngine } from "@/hooks/useTimerEngine";
import { useBeepSystem } from "@/hooks/useBeepSystem";
import { supabase } from "@/lib/supabase";
import { clsx } from "clsx";
import { useEffect, useState } from "react";
import {
  getTimerConfig,
  TIMER_TYPE_LABELS,
  formatDuration,
  getTotalDuration,
  TimerConfig,
  PREP_DURATION,
} from "@/lib/types";

export default function CoachPage() {
  const { session, currentSeconds } = useLiveSession();

  const [alerts, setAlerts] = useState<any[]>([]);
  const [workouts, setWorkouts] = useState<any[]>([]);
  const [currentBlocks, setCurrentBlocks] = useState<any[]>([]);

  // Get active block's timer config
  const activeBlock = currentBlocks.find((b) => b.id === session?.active_block_id);
  const timerConfig: TimerConfig | null = activeBlock ? getTimerConfig(activeBlock) : null;
  const isRunning = session?.timer_status === "RUNNING";

  // Timer Engine
  const engineState = useTimerEngine(currentSeconds, timerConfig, isRunning);

  // Beep System (plays on Coach too)
  const { isAudioUnlocked, unlockAudio } = useBeepSystem(engineState);

  useEffect(() => {
    supabase.from("quick_alerts").select("*").then(({ data }) => setAlerts(data || []));
    supabase
      .from("workouts")
      .select("*")
      .order("date", { ascending: false })
      .then(({ data }) => setWorkouts(data || []));
  }, []);

  useEffect(() => {
    if (session?.current_workout_id) {
      supabase
        .from("workout_blocks")
        .select("*")
        .eq("workout_id", session.current_workout_id)
        .order("block_order", { ascending: true })
        .then(({ data }) => setCurrentBlocks(data || []));
    } else {
      setCurrentBlocks([]);
    }
  }, [session?.current_workout_id]);

  const handleChangeWorkout = async (e: React.ChangeEvent<HTMLSelectElement>) => {
    const w_id = e.target.value;
    if (!w_id) return;
    if (confirm("Isso mudará toda a tela da TV. Continuar?")) {
      await supabase
        .from("live_session")
        .update({
          current_workout_id: w_id,
          active_block_id: null,
          timer_status: "STOPPED",
          paused_elapsed_seconds: 0,
          timer_start_timestamp: null,
        })
        .eq("id", 1);
    }
  };

  const handleSetBlock = async (block_id: string) => {
    await supabase
      .from("live_session")
      .update({
        active_block_id: block_id,
        timer_status: "STOPPED",
        paused_elapsed_seconds: 0,
        timer_start_timestamp: null,
      })
      .eq("id", 1);
  };

  const handlePlay = async () => {
    if (session?.timer_status === "RUNNING") return;
    await supabase
      .from("live_session")
      .update({
        timer_status: "RUNNING",
        timer_start_timestamp: new Date().toISOString(),
      })
      .eq("id", 1);
  };

  const handlePause = async () => {
    if (session?.timer_status !== "RUNNING") return;
    await supabase
      .from("live_session")
      .update({
        timer_status: "PAUSED",
        paused_elapsed_seconds: currentSeconds,
        timer_start_timestamp: null,
      })
      .eq("id", 1);
  };

  const handleStop = async () => {
    if (confirm("Deseja realmente zerar o timer?")) {
      await supabase
        .from("live_session")
        .update({
          timer_status: "STOPPED",
          paused_elapsed_seconds: 0,
          timer_start_timestamp: null,
        })
        .eq("id", 1);
    }
  };

  const fireAlert = async (id: string) => {
    await supabase
      .from("live_session")
      .update({
        active_alert_id: id,
        alert_triggered_at: new Date().toISOString(),
      })
      .eq("id", 1);
  };

  // Timer display color
  const timerColorClass = clsx({
    "text-white": engineState.intensity === "PREP" || session?.timer_status === "STOPPED",
    "text-green-400": engineState.intensity === "WORK" && session?.timer_status === "RUNNING",
    "text-red-400": engineState.intensity === "REST" && session?.timer_status === "RUNNING",
    "text-amber-400 animate-pulse": session?.timer_status === "PAUSED",
  });

  const statusBarClass = clsx("absolute top-0 left-0 w-full h-1", {
    "bg-zinc-700": session?.timer_status === "STOPPED" || !session,
    "bg-green-500 shadow-[0_0_30px_#22c55e]":
      session?.timer_status === "RUNNING" && engineState.intensity === "WORK",
    "bg-red-500 shadow-[0_0_30px_#ef4444]":
      session?.timer_status === "RUNNING" && engineState.intensity === "REST",
    "bg-white":
      session?.timer_status === "RUNNING" && engineState.intensity === "PREP",
    "bg-amber-500": session?.timer_status === "PAUSED",
  });

  return (
    <div className="min-h-screen bg-black text-white flex flex-col font-sans">
      <header className="p-6 border-b border-zinc-900 flex justify-between items-center bg-zinc-950 sticky top-0 z-10">
        <div className="flex flex-col">
          <h1 className="text-xl font-bold tracking-tighter text-zinc-100">Brave Coach</h1>
          <span className="text-xs text-zinc-500 uppercase tracking-widest">Controle Principal</span>
        </div>
        <div className="flex items-center gap-3">
          {/* Audio unlock button */}
          <button
            onClick={unlockAudio}
            className={clsx(
              "p-2 rounded-lg border transition-colors",
              isAudioUnlocked
                ? "border-green-800 bg-green-950 text-green-400"
                : "border-zinc-700 bg-zinc-900 text-zinc-400 animate-pulse"
            )}
          >
            {isAudioUnlocked ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
          </button>
          <Smartphone className="w-5 h-5 text-zinc-600" />
        </div>
      </header>

      <main className="flex-1 p-6 flex flex-col gap-6">
        {/* Seletor Mestre de Treino */}
        <section className="bg-zinc-900 border border-zinc-800 rounded-2xl p-4 flex flex-col gap-2">
          <label className="text-xs font-bold uppercase tracking-widest text-zinc-500 flex items-center">
            <FolderKanban className="w-3 h-3 mr-2" /> Treino da TV
          </label>
          <select
            value={session?.current_workout_id || ""}
            onChange={handleChangeWorkout}
            className="bg-black border border-zinc-800 text-white font-bold p-3 rounded-lg outline-none cursor-pointer"
          >
            <option value="" disabled>
              --- Selecione o WOD ---
            </option>
            {workouts.map((w) => (
              <option key={w.id} value={w.id}>
                {w.title}
              </option>
            ))}
          </select>
        </section>

        {/* Timer Mirror — Rich */}
        <section className="bg-zinc-900 border border-zinc-800 rounded-3xl p-6 text-center flex flex-col items-center shadow-xl relative overflow-hidden">
          <div className={statusBarClass} />

          {/* PREP / Phase label */}
          {session?.timer_status === "RUNNING" && engineState.intensity === "PREP" && (
            <div className="mb-1 text-xs font-black uppercase tracking-widest text-white/80 animate-pulse">
              GET READY
            </div>
          )}

          {/* Round counter */}
          {engineState.totalRounds > 0 && session?.timer_status !== "STOPPED" && (
            <div className="mb-1 flex items-center gap-2">
              <span
                className={clsx("text-xs font-bold uppercase tracking-widest", {
                  "text-green-400": engineState.intensity === "WORK",
                  "text-red-400": engineState.intensity === "REST",
                  "text-zinc-400": engineState.intensity === "PREP",
                })}
              >
                Round {engineState.currentRound} / {engineState.totalRounds}
              </span>
              {engineState.currentStepName && (
                <span className="text-[10px] text-zinc-500 uppercase">
                  · {engineState.currentStepName}
                </span>
              )}
            </div>
          )}

          <span className="text-sm font-bold text-zinc-500 uppercase tracking-widest mb-1">
            Timer na TV
          </span>

          <div
            className={clsx(
              "text-7xl font-black tabular-nums tracking-tighter transition-colors",
              timerColorClass,
              engineState.isLastTenSeconds && isRunning && "animate-pulse scale-110"
            )}
          >
            {engineState.formattedTime}
          </div>

          {/* Next step preview */}
          {engineState.nextStepName && session?.timer_status === "RUNNING" && (
            <div className="mt-1 text-xs text-zinc-500">
              NEXT: <span className="text-zinc-300 font-bold">{engineState.nextStepName}</span>
            </div>
          )}

          {/* Progress bar */}
          {timerConfig && session?.timer_status !== "STOPPED" && (
            <div className="w-full h-1.5 bg-zinc-800 rounded-full mt-3 overflow-hidden">
              <div
                className={clsx("h-full rounded-full transition-all duration-300", {
                  "bg-green-500": engineState.intensity === "WORK",
                  "bg-red-500": engineState.intensity === "REST",
                  "bg-white": engineState.intensity === "PREP",
                })}
                style={{ width: `${engineState.progressPercent}%` }}
              />
            </div>
          )}

          {/* Controls */}
          <div className="mt-5 flex gap-4 w-full">
            <button
              onClick={handlePlay}
              className="flex-1 bg-white text-black py-4 rounded-xl flex justify-center items-center font-bold text-lg hover:bg-zinc-200 transition-transform active:scale-95 shadow-[0_0_20px_rgba(255,255,255,0.2)]"
            >
              <Play className="w-6 h-6 mr-2 fill-current" /> PLAY
            </button>
            <button
              onClick={handlePause}
              className="flex-1 bg-zinc-800 text-white py-4 rounded-xl flex justify-center items-center font-bold text-lg hover:bg-zinc-700 transition-transform active:scale-95"
            >
              <Pause className="w-6 h-6 mr-2 fill-current" /> PAUSA
            </button>
          </div>
          <button
            onClick={handleStop}
            className="w-full mt-3 bg-zinc-950 border border-red-900/50 text-red-500 py-3 rounded-xl flex justify-center items-center text-sm font-bold hover:bg-red-900 hover:text-white transition-colors"
          >
            <Square className="w-4 h-4 mr-2" /> ZERAR TIMER
          </button>
        </section>

        {/* Link para Editor de Layout */}
        <Link
          href="/coach/layout-editor"
          className="flex items-center justify-between p-4 bg-zinc-900 border border-zinc-800 rounded-2xl hover:border-zinc-600 transition-all group active:scale-[0.98]"
        >
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-gradient-to-br from-violet-600/20 to-blue-600/20 border border-violet-500/20">
              <LayoutDashboard className="w-5 h-5 text-violet-400" />
            </div>
            <div>
              <p className="font-bold text-sm text-zinc-200">Editor de Layout da TV</p>
              <p className="text-[10px] text-zinc-500 uppercase tracking-widest">
                Arraste e posicione widgets
              </p>
            </div>
          </div>
          <span className="text-xs text-zinc-600 group-hover:text-zinc-400 transition-colors">→</span>
        </Link>

        {/* Blocos Rápidos */}
        <section className="flex flex-col gap-3">
          <h2 className="text-sm font-bold text-zinc-600 uppercase tracking-widest px-2">
            Trocar Bloco da TV
          </h2>

          {currentBlocks.length === 0 ? (
            <p className="text-center text-zinc-600 text-sm py-4">Nenhum bloco encontrado</p>
          ) : (
            currentBlocks.map((b) => {
              const isAct = session?.active_block_id === b.id;
              const cfg = getTimerConfig(b);
              return (
                <button
                  key={b.id}
                  onClick={() => handleSetBlock(b.id)}
                  className={clsx(
                    "text-left w-full p-4 rounded-xl flex justify-between items-center transition-all",
                    isAct
                      ? "border border-white/20 bg-zinc-800 ring-2 ring-white ring-offset-2 ring-offset-black"
                      : "border border-zinc-800 bg-zinc-900 opacity-70 hover:opacity-100"
                  )}
                >
                  <div>
                    <p className={clsx("font-bold uppercase", isAct ? "text-white" : "text-zinc-300")}>
                      {TIMER_TYPE_LABELS[cfg.type] || cfg.type}
                    </p>
                    <p className="text-xs text-zinc-400">
                      {formatDuration(getTotalDuration(cfg))}
                      {cfg.rounds && cfg.rounds > 1 ? ` · ${cfg.rounds} rounds` : ""}
                    </p>
                  </div>
                  {isAct ? (
                    <span className="text-xs bg-white text-black font-bold px-3 py-1 rounded-full flex items-center">
                      <span className="w-2 h-2 rounded-full bg-green-500 mr-2 animate-pulse" />
                      Ativo
                    </span>
                  ) : (
                    <span className="text-xs text-zinc-500 px-3 py-1 bg-black rounded-full border border-zinc-800">
                      Ativar
                    </span>
                  )}
                </button>
              );
            })
          )}
        </section>

        {/* Alertas na TV */}
        <section className="flex flex-col gap-3 mb-12">
          <h2 className="text-sm font-bold text-zinc-600 uppercase tracking-widest px-2 flex items-center">
            <Megaphone className="w-4 h-4 mr-2" /> Alertas na TV
          </h2>
          <div className="grid grid-cols-2 gap-3">
            {alerts.map((a) => (
              <button
                key={a.id}
                onClick={() => fireAlert(a.id)}
                className={clsx(
                  "text-white font-bold py-6 rounded-xl leading-tight shadow-lg active:scale-95 transition-transform text-sm px-2",
                  a.category_color === "bg-yellow-500" ? "bg-yellow-500 text-black" : a.category_color
                )}
              >
                {a.button_label}
              </button>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}
