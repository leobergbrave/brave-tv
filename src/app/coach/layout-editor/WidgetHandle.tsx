"use client";

import { useRef, useState, useCallback } from "react";
import { X, GripVertical } from "lucide-react";
import { WidgetGeometry, WidgetKey, WIDGET_LABELS, WIDGET_COLORS } from "@/lib/types";

interface WidgetHandleProps {
  widgetKey: WidgetKey;
  geometry: WidgetGeometry;
  canvasRect: DOMRect | null;
  isSelected: boolean;
  onSelect: () => void;
  onMove: (x: number, y: number) => void;
  onResize: (w: number, h: number) => void;
  onHide: () => void;
  children: React.ReactNode;
}

export default function WidgetHandle({
  widgetKey,
  geometry,
  canvasRect,
  isSelected,
  onSelect,
  onMove,
  onResize,
  onHide,
  children,
}: WidgetHandleProps) {
  const [isDragging, setIsDragging] = useState(false);
  const [isResizing, setIsResizing] = useState(false);
  const dragStartRef = useRef<{ startX: number; startY: number; origX: number; origY: number } | null>(null);
  const resizeStartRef = useRef<{ startX: number; startY: number; origW: number; origH: number } | null>(null);

  const color = WIDGET_COLORS[widgetKey];
  const label = WIDGET_LABELS[widgetKey];

  // ── Drag Logic ───────────────────────────────────
  const handleDragStart = useCallback((e: React.PointerEvent) => {
    if ((e.target as HTMLElement).dataset.resize) return;
    e.preventDefault();
    e.stopPropagation();
    onSelect();
    setIsDragging(true);
    (e.target as HTMLElement).closest("[data-widget]")?.setPointerCapture(e.pointerId);

    dragStartRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      origX: geometry.x,
      origY: geometry.y,
    };
  }, [geometry.x, geometry.y, onSelect]);

  const handleDragMove = useCallback((e: React.PointerEvent) => {
    if (!canvasRect) return;

    if (isDragging && dragStartRef.current) {
      e.preventDefault();
      const dx = e.clientX - dragStartRef.current.startX;
      const dy = e.clientY - dragStartRef.current.startY;
      const pctX = (dx / canvasRect.width) * 100;
      const pctY = (dy / canvasRect.height) * 100;
      const newX = Math.max(0, Math.min(100 - geometry.w, dragStartRef.current.origX + pctX));
      const newY = Math.max(0, Math.min(100 - geometry.h, dragStartRef.current.origY + pctY));
      onMove(Math.round(newX * 10) / 10, Math.round(newY * 10) / 10);
    }

    if (isResizing && resizeStartRef.current) {
      e.preventDefault();
      const dx = e.clientX - resizeStartRef.current.startX;
      const dy = e.clientY - resizeStartRef.current.startY;
      const pctW = (dx / canvasRect.width) * 100;
      const pctH = (dy / canvasRect.height) * 100;
      const newW = Math.max(8, Math.min(100 - geometry.x, resizeStartRef.current.origW + pctW));
      const newH = Math.max(6, Math.min(100 - geometry.y, resizeStartRef.current.origH + pctH));
      onResize(Math.round(newW * 10) / 10, Math.round(newH * 10) / 10);
    }
  }, [isDragging, isResizing, canvasRect, geometry, onMove, onResize]);

  const handleDragEnd = useCallback(() => {
    setIsDragging(false);
    setIsResizing(false);
    dragStartRef.current = null;
    resizeStartRef.current = null;
  }, []);

  // ── Resize Logic ─────────────────────────────────
  const handleResizeStart = useCallback((e: React.PointerEvent) => {
    e.preventDefault();
    e.stopPropagation();
    onSelect();
    setIsResizing(true);
    (e.target as HTMLElement).setPointerCapture(e.pointerId);

    resizeStartRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      origW: geometry.w,
      origH: geometry.h,
    };
  }, [geometry.w, geometry.h, onSelect]);

  if (!geometry.visible) return null;

  return (
    <div
      data-widget={widgetKey}
      className="absolute select-none"
      style={{
        left: `${geometry.x}%`,
        top: `${geometry.y}%`,
        width: `${geometry.w}%`,
        height: `${geometry.h}%`,
        zIndex: isSelected ? 50 : 10,
        touchAction: "none",
      }}
      onPointerDown={handleDragStart}
      onPointerMove={handleDragMove}
      onPointerUp={handleDragEnd}
      onPointerCancel={handleDragEnd}
    >
      {/* Widget Wrapper */}
      <div
        className="w-full h-full rounded-lg overflow-hidden relative transition-shadow duration-200"
        style={{
          border: `2px ${isSelected ? "solid" : "dashed"} ${isSelected ? color : color + "80"}`,
          boxShadow: isSelected ? `0 0 20px ${color}40, 0 0 40px ${color}20` : "none",
          backgroundColor: `${color}10`,
        }}
      >
        {/* Label Bar */}
        <div
          className="absolute top-0 left-0 right-0 flex items-center justify-between px-2 py-1 text-[10px] font-bold uppercase tracking-wider"
          style={{ backgroundColor: color + "30", color }}
        >
          <span className="flex items-center gap-1">
            <GripVertical className="w-3 h-3 opacity-60" />
            {label}
          </span>
          <button
            onClick={(e) => { e.stopPropagation(); onHide(); }}
            className="p-0.5 rounded hover:bg-white/20 transition-colors"
            title="Ocultar Widget"
          >
            <X className="w-3 h-3" />
          </button>
        </div>

        {/* Widget Content Preview */}
        <div className="w-full h-full flex items-center justify-center pt-6 px-2 pb-2 pointer-events-none">
          {children}
        </div>

        {/* Resize Handle (corner) */}
        <div
          data-resize="true"
          className="absolute bottom-0 right-0 w-5 h-5 cursor-se-resize"
          style={{ touchAction: "none" }}
          onPointerDown={handleResizeStart}
        >
          <svg width="14" height="14" viewBox="0 0 14 14" className="absolute bottom-0.5 right-0.5" style={{ color }}>
            <path d="M12 2L2 12M12 6L6 12M12 10L10 12" stroke="currentColor" strokeWidth="1.5" fill="none" strokeLinecap="round" />
          </svg>
        </div>
      </div>

      {/* Drag Indicator */}
      {isDragging && (
        <div
          className="absolute -top-6 left-1/2 -translate-x-1/2 text-[9px] font-mono px-2 py-0.5 rounded-full whitespace-nowrap"
          style={{ backgroundColor: color, color: "#000" }}
        >
          {Math.round(geometry.x)}%, {Math.round(geometry.y)}%
        </div>
      )}

      {/* Resize Indicator */}
      {isResizing && (
        <div
          className="absolute -bottom-6 right-0 text-[9px] font-mono px-2 py-0.5 rounded-full whitespace-nowrap"
          style={{ backgroundColor: color, color: "#000" }}
        >
          {Math.round(geometry.w)}% × {Math.round(geometry.h)}%
        </div>
      )}
    </div>
  );
}
