"use client";

import { useState, useRef, useCallback, useEffect } from "react";
import { ArrowLeft, Save, RotateCcw, Plus, Eye, EyeOff, Check, Loader2, LayoutDashboard } from "lucide-react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { useLiveSession } from "@/hooks/useLiveSession";
import {
  LayoutGeometry,
  WidgetKey,
  WidgetGeometry,
  WIDGET_LABELS,
  WIDGET_COLORS,
  DEFAULT_LAYOUT,
} from "@/lib/types";
import WidgetHandle from "./WidgetHandle";

export default function LayoutEditorPage() {
  const { session, layoutGeometry: serverLayout } = useLiveSession();

  const [layout, setLayout] = useState<LayoutGeometry>(DEFAULT_LAYOUT);
  const [selectedWidget, setSelectedWidget] = useState<WidgetKey | null>(null);
  const [hasChanges, setHasChanges] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [showInventory, setShowInventory] = useState(false);

  const canvasRef = useRef<HTMLDivElement>(null);
  const [canvasRect, setCanvasRect] = useState<DOMRect | null>(null);

  // Sync from server on first load
  useEffect(() => {
    if (session?.layout_geometry) {
      setLayout(session.layout_geometry);
    }
  }, [session?.layout_geometry]);

  // Update canvas rect on resize
  useEffect(() => {
    const update = () => {
      if (canvasRef.current) {
        setCanvasRect(canvasRef.current.getBoundingClientRect());
      }
    };
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, []);

  // ── Widget Mutators ──────────────────────────────
  const updateWidget = useCallback((key: WidgetKey, partial: Partial<WidgetGeometry>) => {
    setLayout((prev) => ({
      ...prev,
      [key]: { ...prev[key], ...partial },
    }));
    setHasChanges(true);
    setSaved(false);
  }, []);

  const hideWidget = useCallback((key: WidgetKey) => {
    updateWidget(key, { visible: false });
  }, [updateWidget]);

  const showWidget = useCallback((key: WidgetKey) => {
    updateWidget(key, { visible: true });
    setShowInventory(false);
  }, [updateWidget]);

  // ── Save / Reset ─────────────────────────────────
  const handleSave = async () => {
    setSaving(true);
    const { error } = await supabase
      .from("live_session")
      .update({ layout_geometry: layout })
      .eq("id", 1);

    setSaving(false);
    if (!error) {
      setHasChanges(false);
      setSaved(true);
      // Haptic feedback
      if (navigator.vibrate) navigator.vibrate(50);
      setTimeout(() => setSaved(false), 2500);
    }
  };

  const handleReset = () => {
    if (confirm("Resetar para o layout padrão?")) {
      setLayout(DEFAULT_LAYOUT);
      setHasChanges(true);
      setSaved(false);
    }
  };

  // Deselect on canvas click
  const handleCanvasClick = () => {
    setSelectedWidget(null);
  };

  // Hidden widget list
  const hiddenWidgets = (Object.keys(layout) as WidgetKey[]).filter(
    (k) => !layout[k].visible
  );

  return (
    <div className="min-h-screen bg-black text-white flex flex-col font-sans">
      {/* ── Header ──────────────────────────────── */}
      <header className="px-4 py-3 border-b border-zinc-900 flex items-center justify-between bg-zinc-950 sticky top-0 z-40">
        <div className="flex items-center gap-3">
          <Link
            href="/coach"
            className="p-2 rounded-xl bg-zinc-900 border border-zinc-800 hover:bg-zinc-800 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <h1 className="text-sm font-bold tracking-tight flex items-center gap-2">
              <LayoutDashboard className="w-4 h-4 text-zinc-500" />
              Editor de Layout
            </h1>
            <p className="text-[10px] text-zinc-600 uppercase tracking-widest">
              Arraste e redimensione os widgets
            </p>
          </div>
        </div>

        {/* Change indicator */}
        {hasChanges && (
          <span className="text-[10px] px-2 py-1 rounded-full bg-amber-500/20 text-amber-400 font-bold uppercase tracking-wider animate-pulse">
            Não Salvo
          </span>
        )}
        {saved && (
          <span className="text-[10px] px-2 py-1 rounded-full bg-green-500/20 text-green-400 font-bold uppercase tracking-wider flex items-center gap-1">
            <Check className="w-3 h-3" /> Salvo
          </span>
        )}
      </header>

      {/* ── Canvas Area ─────────────────────────── */}
      <main className="flex-1 flex flex-col items-center justify-center p-4 gap-4">
        {/* 16:9 Container */}
        <div className="w-full max-w-[680px]">
          <div
            ref={canvasRef}
            className="relative w-full bg-zinc-950 border-2 border-zinc-800 rounded-2xl overflow-hidden"
            style={{ aspectRatio: "16 / 9" }}
            onClick={handleCanvasClick}
          >
            {/* Grid lines */}
            <div className="absolute inset-0 pointer-events-none opacity-[0.06]">
              <div className="absolute left-[25%] top-0 bottom-0 w-px bg-white" />
              <div className="absolute left-[50%] top-0 bottom-0 w-px bg-white" />
              <div className="absolute left-[75%] top-0 bottom-0 w-px bg-white" />
              <div className="absolute top-[33.3%] left-0 right-0 h-px bg-white" />
              <div className="absolute top-[66.6%] left-0 right-0 h-px bg-white" />
            </div>

            {/* Corner labels */}
            <span className="absolute top-2 left-3 text-[8px] text-zinc-700 font-mono">16:9 Preview</span>

            {/* ── Timer Widget ────────────────── */}
            <WidgetHandle
              widgetKey="timer"
              geometry={layout.timer}
              canvasRect={canvasRect}
              isSelected={selectedWidget === "timer"}
              onSelect={() => setSelectedWidget("timer")}
              onMove={(x, y) => updateWidget("timer", { x, y })}
              onResize={(w, h) => updateWidget("timer", { w, h })}
              onHide={() => hideWidget("timer")}
            >
              <div className="text-center">
                <p className="text-white/60 font-black text-2xl sm:text-3xl tabular-nums tracking-tighter leading-none">
                  00:00
                </p>
                <p className="text-white/20 text-[8px] uppercase tracking-widest mt-1">Timer</p>
              </div>
            </WidgetHandle>

            {/* ── WOD List Widget ─────────────── */}
            <WidgetHandle
              widgetKey="wod_list"
              geometry={layout.wod_list}
              canvasRect={canvasRect}
              isSelected={selectedWidget === "wod_list"}
              onSelect={() => setSelectedWidget("wod_list")}
              onMove={(x, y) => updateWidget("wod_list", { x, y })}
              onResize={(w, h) => updateWidget("wod_list", { w, h })}
              onHide={() => hideWidget("wod_list")}
            >
              <div className="text-left w-full px-1">
                <p className="text-white/40 text-[8px] sm:text-[9px] font-black uppercase tracking-widest mb-1">
                  Blocos do WOD
                </p>
                <div className="space-y-0.5">
                  <div className="bg-white/10 rounded h-2 w-full" />
                  <div className="bg-white/5 rounded h-2 w-3/4" />
                  <div className="bg-white/5 rounded h-2 w-5/6" />
                </div>
              </div>
            </WidgetHandle>

            {/* ── Sponsor Widget ──────────────── */}
            <WidgetHandle
              widgetKey="sponsor"
              geometry={layout.sponsor}
              canvasRect={canvasRect}
              isSelected={selectedWidget === "sponsor"}
              onSelect={() => setSelectedWidget("sponsor")}
              onMove={(x, y) => updateWidget("sponsor", { x, y })}
              onResize={(w, h) => updateWidget("sponsor", { w, h })}
              onHide={() => hideWidget("sponsor")}
            >
              <div className="text-center">
                <div className="w-6 h-6 sm:w-8 sm:h-8 rounded-lg bg-white/10 mx-auto mb-1 flex items-center justify-center">
                  <span className="text-[8px] text-white/30">LOGO</span>
                </div>
                <p className="text-white/20 text-[7px] uppercase tracking-widest">Patrocinador</p>
              </div>
            </WidgetHandle>

            {/* ── Alerts Bar Widget ───────────── */}
            <WidgetHandle
              widgetKey="alerts_bar"
              geometry={layout.alerts_bar}
              canvasRect={canvasRect}
              isSelected={selectedWidget === "alerts_bar"}
              onSelect={() => setSelectedWidget("alerts_bar")}
              onMove={(x, y) => updateWidget("alerts_bar", { x, y })}
              onResize={(w, h) => updateWidget("alerts_bar", { w, h })}
              onHide={() => hideWidget("alerts_bar")}
            >
              <div className="w-full flex items-center justify-center">
                <div className="bg-red-500/20 rounded-lg px-3 py-1">
                  <p className="text-red-400/60 text-[8px] sm:text-[9px] font-bold uppercase tracking-wider">
                    ⚡ ALERTA
                  </p>
                </div>
              </div>
            </WidgetHandle>
          </div>
        </div>

        {/* ── Widget Inventory (Hidden) ────────── */}
        {hiddenWidgets.length > 0 && (
          <div className="w-full max-w-[680px]">
            <button
              onClick={() => setShowInventory(!showInventory)}
              className="w-full flex items-center justify-between px-4 py-3 bg-zinc-900 border border-zinc-800 rounded-xl text-sm font-bold text-zinc-400 hover:text-zinc-200 transition-colors"
            >
              <span className="flex items-center gap-2">
                <EyeOff className="w-4 h-4" />
                Widgets Ocultos ({hiddenWidgets.length})
              </span>
              <Plus className={`w-4 h-4 transition-transform ${showInventory ? "rotate-45" : ""}`} />
            </button>

            {showInventory && (
              <div className="mt-2 grid grid-cols-2 gap-2">
                {hiddenWidgets.map((key) => (
                  <button
                    key={key}
                    onClick={() => showWidget(key)}
                    className="flex items-center gap-2 px-4 py-3 rounded-xl border border-zinc-800 bg-zinc-900 hover:bg-zinc-800 transition-all text-left"
                  >
                    <div
                      className="w-3 h-3 rounded-full"
                      style={{ backgroundColor: WIDGET_COLORS[key] }}
                    />
                    <div>
                      <p className="text-sm font-bold text-zinc-300">{WIDGET_LABELS[key]}</p>
                      <p className="text-[10px] text-zinc-600">Toque para restaurar</p>
                    </div>
                    <Eye className="w-4 h-4 text-zinc-600 ml-auto" />
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </main>

      {/* ── Bottom Toolbar ──────────────────────── */}
      <footer className="sticky bottom-0 px-4 py-3 border-t border-zinc-900 bg-zinc-950/95 backdrop-blur-lg flex gap-3 z-40">
        <button
          onClick={handleReset}
          className="px-4 py-3 rounded-xl bg-zinc-900 border border-zinc-800 text-zinc-400 font-bold text-sm hover:bg-zinc-800 transition-colors flex items-center gap-2"
        >
          <RotateCcw className="w-4 h-4" />
          Resetar
        </button>

        <button
          onClick={handleSave}
          disabled={!hasChanges || saving}
          className={`flex-1 py-3 rounded-xl font-bold text-sm flex items-center justify-center gap-2 transition-all ${
            hasChanges && !saving
              ? "bg-white text-black shadow-[0_0_30px_rgba(255,255,255,0.15)] hover:bg-zinc-200 active:scale-[0.98]"
              : "bg-zinc-900 text-zinc-600 border border-zinc-800 cursor-not-allowed"
          }`}
        >
          {saving ? (
            <><Loader2 className="w-4 h-4 animate-spin" /> Salvando...</>
          ) : saved ? (
            <><Check className="w-4 h-4" /> Layout Salvo!</>
          ) : (
            <><Save className="w-4 h-4" /> Salvar Layout</>
          )}
        </button>
      </footer>
    </div>
  );
}
