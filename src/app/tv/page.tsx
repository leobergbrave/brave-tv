"use client";

import { MonitorPlay, Volume2 } from "lucide-react";
import { useLiveSession } from "@/hooks/useLiveSession";
import { useTimerEngine } from "@/hooks/useTimerEngine";
import { useBeepSystem } from "@/hooks/useBeepSystem";
import { supabase } from "@/lib/supabase";
import { clsx } from "clsx";
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { getTimerConfig, TimerConfig, TIMER_TYPE_LABELS } from "@/lib/types";

export default function TVPage() {
  const { session, currentSeconds, layoutGeometry } = useLiveSession();

  const [activeAlert, setActiveAlert] = useState<{ msg: string; color: string } | null>(null);
  const [alertsCatalog, setAlertsCatalog] = useState<Record<string, any>>({});
  const [workoutTitle, setWorkoutTitle] = useState<string>("Brave TV - Aguardando WOD");
  const [blocks, setBlocks] = useState<any[]>([]);

  // Active block & timer config
  const activeBlockData = blocks.find((b) => b.id === session?.active_block_id);
  const timerConfig: TimerConfig | null = activeBlockData ? getTimerConfig(activeBlockData) : null;
  const isRunning = session?.timer_status === "RUNNING";

  // Timer Engine
  const engine = useTimerEngine(currentSeconds, timerConfig, isRunning);

  // Beep System
  const { isAudioUnlocked, unlockAudio } = useBeepSystem(engine);

  // Load alerts catalog
  useEffect(() => {
    supabase
      .from("quick_alerts")
      .select("*")
      .then(({ data }) => {
        if (data) {
          const catalog: Record<string, any> = {};
          data.forEach((a) => (catalog[a.id] = a));
          setAlertsCatalog(catalog);
        }
      });
  }, []);

  // Monitor alert changes
  useEffect(() => {
    if (session?.alert_triggered_at && session?.active_alert_id) {
      const alertData = alertsCatalog[session.active_alert_id];
      if (alertData) {
        setActiveAlert({ msg: alertData.display_message, color: alertData.category_color });
        const tm = setTimeout(() => setActiveAlert(null), 8000);
        return () => clearTimeout(tm);
      }
    }
  }, [session?.alert_triggered_at, session?.active_alert_id, alertsCatalog]);

  // Load workout data
  useEffect(() => {
    if (!session?.current_workout_id) {
      setWorkoutTitle("Nenhum Treino Selecionado");
      setBlocks([]);
      return;
    }
    supabase
      .from("workouts")
      .select("title")
      .eq("id", session.current_workout_id)
      .single()
      .then(({ data }) => setWorkoutTitle(data?.title || "WOD sem Nome"));

    supabase
      .from("workout_blocks")
      .select("*")
      .eq("workout_id", session.current_workout_id)
      .order("block_order", { ascending: true })
      .then(({ data }) => setBlocks(data || []));
  }, [session?.current_workout_id]);

  // ── Timer Color ───────────────────────────────────
  const timerColorClass = clsx({
    "text-white": !session || session.timer_status === "STOPPED",
    "text-white drop-shadow-[0_0_40px_rgba(255,255,255,0.5)]":
      engine.intensity === "PREP" && isRunning,
    "text-green-500 drop-shadow-[0_0_60px_rgba(34,197,94,0.4)]":
      engine.intensity === "WORK" && isRunning,
    "text-red-500 drop-shadow-[0_0_60px_rgba(239,68,68,0.4)]":
      engine.intensity === "REST" && isRunning,
    "text-amber-400 animate-pulse": session?.timer_status === "PAUSED",
  });

  // Layout widgets
  const timerGeo = layoutGeometry.timer;
  const wodGeo = layoutGeometry.wod_list;
  const sponsorGeo = layoutGeometry.sponsor;
  const alertsGeo = layoutGeometry.alerts_bar;

  return (
    <div className="w-screen h-screen bg-black text-white overflow-hidden relative font-sans">
      {/* ── Audio Unlock Overlay ──────────────────── */}
      {!isAudioUnlocked && (
        <button
          onClick={unlockAudio}
          className="absolute top-3 right-3 z-50 flex items-center gap-2 px-4 py-2 bg-zinc-900/90 border border-zinc-700 rounded-full text-xs font-bold text-zinc-300 hover:bg-zinc-800 transition-colors animate-pulse backdrop-blur-sm"
        >
          <Volume2 className="w-4 h-4" />
          Ativar Som
        </button>
      )}

      {/* ── Title Bar ────────────────────────────── */}
      <header className="absolute top-0 left-0 right-0 flex justify-between items-center px-[2vw] py-[1vh] z-30">
        <h1
          className="font-extrabold tracking-tighter text-zinc-100 uppercase"
          style={{ fontSize: "clamp(1rem, 2.5vw, 2.5rem)" }}
        >
          {workoutTitle}
        </h1>
        <div className="flex items-center gap-2 text-zinc-500">
          <MonitorPlay className="w-[1.5vw] h-[1.5vw] min-w-4 min-h-4" />
          <span
            className="font-semibold uppercase tracking-widest"
            style={{ fontSize: "clamp(0.5rem, 0.8vw, 0.9rem)" }}
          >
            TV Display
          </span>
        </div>
      </header>

      {/* ── WOD Blocks Widget ────────────────────── */}
      <AnimatePresence>
        {wodGeo.visible && (
          <motion.section
            key="wod_list"
            initial={{ opacity: 0, x: -30 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -30 }}
            transition={{ duration: 0.5 }}
            className="absolute overflow-y-auto flex flex-col gap-[0.8vh]"
            style={{
              top: `${wodGeo.y}%`,
              left: `${wodGeo.x}%`,
              width: `${wodGeo.w}%`,
              height: `${wodGeo.h}%`,
            }}
          >
            <h2
              className="text-zinc-600 uppercase tracking-widest font-bold flex items-center mb-[0.5vh]"
              style={{ fontSize: "clamp(0.5rem, 0.85vw, 0.9rem)" }}
            >
              Estrutura do Treino
            </h2>

            {blocks.length === 0 ? (
              <div className="text-zinc-700 italic" style={{ fontSize: "clamp(0.6rem, 0.9vw, 1rem)" }}>
                O Coach ainda não carregou os blocos.
              </div>
            ) : (
              blocks.map((block) => {
                const isActive = session?.active_block_id === block.id;
                const cfg = getTimerConfig(block);
                return (
                  <div
                    key={block.id}
                    className={clsx(
                      "p-[1.2vw] rounded-[1vw] relative overflow-hidden transition-all duration-500",
                      isActive
                        ? "bg-zinc-800 border-zinc-500 shadow-2xl scale-100 ring-2 ring-white/20"
                        : "bg-zinc-900 border-zinc-800 opacity-40 scale-[0.98]"
                    )}
                  >
                    {isActive && (
                      <div
                        className={clsx("absolute left-0 top-0 w-[0.25vw] h-full animate-pulse", {
                          "bg-green-500": engine.intensity === "WORK",
                          "bg-red-500": engine.intensity === "REST",
                          "bg-white": engine.intensity === "PREP" || session?.timer_status === "STOPPED",
                        })}
                      />
                    )}
                    <h3
                      className={clsx(
                        "tracking-tight uppercase font-black",
                        isActive ? "text-white" : "text-zinc-400"
                      )}
                      style={{
                        fontSize: isActive
                          ? "clamp(0.9rem, 1.5vw, 1.6rem)"
                          : "clamp(0.7rem, 1.2vw, 1.3rem)",
                      }}
                    >
                      {TIMER_TYPE_LABELS[cfg.type] || cfg.type}
                    </h3>
                    <p
                      className="text-zinc-400 font-medium"
                      style={{ fontSize: "clamp(0.5rem, 0.8vw, 0.85rem)" }}
                    >
                      {block.content?.split("\n")[0] || ""}
                    </p>

                    {isActive && block.content && (
                      <div
                        className="mt-[0.8vh] font-medium text-zinc-200 font-mono whitespace-pre-wrap"
                        style={{ fontSize: "clamp(0.6rem, 1vw, 1.1rem)" }}
                      >
                        {block.content}
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </motion.section>
        )}
      </AnimatePresence>

      {/* ── Timer Widget (RICH) ──────────────────── */}
      <AnimatePresence>
        {timerGeo.visible && (
          <motion.section
            key="timer"
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.8 }}
            transition={{ duration: 0.5 }}
            className="absolute flex flex-col items-center justify-center"
            style={{
              top: `${timerGeo.y}%`,
              left: `${timerGeo.x}%`,
              width: `${timerGeo.w}%`,
              height: `${timerGeo.h}%`,
            }}
          >
            {/* PREP phase giant label */}
            <AnimatePresence>
              {engine.intensity === "PREP" && isRunning && (
                <motion.div
                  initial={{ opacity: 0, y: -20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  className="text-white font-black uppercase tracking-widest animate-pulse"
                  style={{ fontSize: "clamp(0.8rem, 2vw, 2rem)" }}
                >
                  GET READY
                </motion.div>
              )}
            </AnimatePresence>

            {/* Round counter */}
            {engine.totalRounds > 0 && session?.timer_status !== "STOPPED" && (
              <div className="flex items-center gap-[0.8vw] mb-[0.5vh]">
                <span
                  className={clsx("font-bold uppercase tracking-widest", {
                    "text-green-400": engine.intensity === "WORK",
                    "text-red-400": engine.intensity === "REST",
                    "text-white/60": engine.intensity === "PREP",
                  })}
                  style={{ fontSize: "clamp(0.6rem, 1.2vw, 1.3rem)" }}
                >
                  Round {engine.currentRound} / {engine.totalRounds}
                </span>
                {engine.currentStepName && engine.intensity !== "PREP" && (
                  <span
                    className="text-zinc-500 uppercase"
                    style={{ fontSize: "clamp(0.5rem, 0.9vw, 1rem)" }}
                  >
                    · {engine.currentStepName}
                  </span>
                )}
              </div>
            )}

            {/* Timer number */}
            <div
              className={clsx(
                "font-black tracking-tighter leading-none tabular-nums transition-all duration-300",
                timerColorClass,
                engine.isLastTenSeconds && isRunning && "animate-pulse scale-110"
              )}
              style={{ fontSize: "clamp(3rem, 12vw, 18rem)" }}
            >
              {engine.formattedTime}
            </div>

            {/* Current step name (for VARIABLE_INTERVAL / TABATA) */}
            {engine.currentStepName &&
              engine.intensity !== "PREP" &&
              isRunning &&
              (timerConfig?.type === "VARIABLE_INTERVAL" || timerConfig?.type === "TABATA") && (
                <div
                  className={clsx("font-black uppercase tracking-wide mt-[0.3vh]", {
                    "text-green-400/80": engine.intensity === "WORK",
                    "text-red-400/80": engine.intensity === "REST",
                  })}
                  style={{ fontSize: "clamp(0.8rem, 2vw, 2.2rem)" }}
                >
                  {engine.currentStepName}
                </div>
              )}

            {/* Next step preview */}
            {engine.nextStepName && isRunning && engine.intensity !== "PREP" && (
              <div
                className="text-zinc-500 mt-[0.2vh]"
                style={{ fontSize: "clamp(0.5rem, 1vw, 1.1rem)" }}
              >
                NEXT:{" "}
                <span className="text-zinc-300 font-bold">{engine.nextStepName}</span>
              </div>
            )}

            {/* Progress bar */}
            {timerConfig && session?.timer_status !== "STOPPED" && engine.intensity !== "PREP" && (
              <div
                className="w-[80%] bg-zinc-800/60 rounded-full mt-[1vh] overflow-hidden"
                style={{ height: "clamp(3px, 0.4vh, 6px)" }}
              >
                <motion.div
                  className={clsx("h-full rounded-full", {
                    "bg-green-500": engine.intensity === "WORK",
                    "bg-red-500": engine.intensity === "REST",
                  })}
                  animate={{ width: `${engine.progressPercent}%` }}
                  transition={{ duration: 0.3, ease: "linear" }}
                />
              </div>
            )}

            {/* Finished overlay */}
            <AnimatePresence>
              {engine.isFinished && session?.timer_status === "RUNNING" && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.5 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0 }}
                  className="absolute inset-0 flex items-center justify-center"
                >
                  <div
                    className="text-white font-black uppercase tracking-widest animate-pulse"
                    style={{ fontSize: "clamp(1.5rem, 4vw, 5rem)" }}
                  >
                    TEMPO!
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.section>
        )}
      </AnimatePresence>

      {/* ── Sponsor Widget ───────────────────────── */}
      <AnimatePresence>
        {sponsorGeo.visible && activeBlockData?.sponsor_logo_url && (
          <motion.section
            key="sponsor"
            initial={{ opacity: 0, x: 30 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 30 }}
            transition={{ duration: 0.7 }}
            className="absolute flex items-center gap-[1vw]"
            style={{
              top: `${sponsorGeo.y}%`,
              left: `${sponsorGeo.x}%`,
              width: `${sponsorGeo.w}%`,
              height: `${sponsorGeo.h}%`,
            }}
          >
            <div
              className="rounded-[1vw] overflow-hidden bg-white/5 backdrop-blur border border-white/10 flex items-center justify-center"
              style={{ width: "30%", height: "80%", padding: "2%" }}
            >
              <img
                src={activeBlockData.sponsor_logo_url}
                alt="Sponsor"
                className="max-w-full max-h-full object-contain drop-shadow-xl"
              />
            </div>
            <div className="flex-1">
              <p
                className="font-black tracking-widest uppercase text-white/50"
                style={{ fontSize: "clamp(0.5rem, 1vw, 1.1rem)" }}
              >
                Oferecimento
              </p>
              {activeBlockData.sponsor_slogan && (
                <p
                  className="text-zinc-300 font-medium"
                  style={{ fontSize: "clamp(0.7rem, 1.3vw, 1.5rem)" }}
                >
                  {activeBlockData.sponsor_slogan}
                </p>
              )}
            </div>
          </motion.section>
        )}
      </AnimatePresence>

      {/* ── Alerts Bar Widget ────────────────────── */}
      <AnimatePresence>
        {alertsGeo.visible && activeAlert && (
          <motion.div
            key="alert"
            initial={{ opacity: 0, y: 40 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 40 }}
            transition={{ duration: 0.5, ease: "easeOut" }}
            className="absolute flex items-center justify-center z-50"
            style={{
              top: `${alertsGeo.y}%`,
              left: `${alertsGeo.x}%`,
              width: `${alertsGeo.w}%`,
              height: `${alertsGeo.h}%`,
            }}
          >
            <div
              className={clsx(
                "text-white font-black uppercase px-[3vw] py-[1.5vh] rounded-[1.5vw] tracking-tighter shadow-2xl w-full h-full flex items-center justify-center",
                activeAlert.color
              )}
              style={{ fontSize: "clamp(1.2rem, 3vw, 3.5rem)" }}
            >
              {activeAlert.msg}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
