"use client";

import { useEffect, useState, useRef } from "react";
import { supabase } from "@/lib/supabase";
import { LiveSession, LayoutGeometry, DEFAULT_LAYOUT } from "@/lib/types";

export type { LiveSession };

export function useLiveSession() {
  const [session, setSession] = useState<LiveSession | null>(null);
  const [currentSeconds, setCurrentSeconds] = useState(0);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);

  // Busca inicial e inscrição no WebSocket
  useEffect(() => {
    async function fetchInitial() {
      const { data } = await supabase
        .from("live_session")
        .select("*")
        .eq("id", 1)
        .single();
      
      if (data) setSession(data as LiveSession);
    }
    fetchInitial();

    const channel = supabase
      .channel("live_session_changes")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "live_session" },
        (payload) => {
          setSession(payload.new as LiveSession);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  // Motor do Relógio
  useEffect(() => {
    if (!session) return;

    if (session.timer_status === "STOPPED") {
      setCurrentSeconds(0);
      if (intervalRef.current) clearInterval(intervalRef.current);
    } 
    else if (session.timer_status === "PAUSED") {
      setCurrentSeconds(session.paused_elapsed_seconds);
      if (intervalRef.current) clearInterval(intervalRef.current);
    } 
    else if (session.timer_status === "RUNNING") {
      if (session.timer_start_timestamp) {
        const start = new Date(session.timer_start_timestamp).getTime();
        
        intervalRef.current = setInterval(() => {
          const now = new Date().getTime();
          const deltaSecs = Math.floor((now - start) / 1000);
          setCurrentSeconds(session.paused_elapsed_seconds + deltaSecs);
        }, 100);
      }
    }

    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [session?.timer_status, session?.timer_start_timestamp, session?.paused_elapsed_seconds]);

  // Layout geometry com fallback
  const layoutGeometry: LayoutGeometry = session?.layout_geometry ?? DEFAULT_LAYOUT;

  // Formatação do timer
  const formatTime = (totalSeconds: number) => {
    const min = Math.floor(Math.abs(totalSeconds) / 60).toString().padStart(2, "0");
    const sec = (Math.abs(totalSeconds) % 60).toString().padStart(2, "0");
    return `${min}:${sec}`;
  };

  return {
    session,
    currentSeconds,
    formattedTime: formatTime(currentSeconds),
    layoutGeometry,
  };
}
