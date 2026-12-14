"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { useTimerBroadcast, BroadcastPayload } from "@/components/stream/useTimerBroadcast";
import type { TimerInitialState } from "@/lib/timer-initial";

interface Props {
  initialState: TimerInitialState;
}

export function OBSStreamDurationClient({ initialState }: Props) {
  const [message, setMessage] = useState(initialState.message);
  const [running, setRunning] = useState(initialState.running);
  const [remaining, setRemaining] = useState(initialState.remaining);
  const [finished, setFinished] = useState(initialState.finished);
  const [broadcastTick, setBroadcastTick] = useState(0);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (!running) return;
    intervalRef.current = setInterval(() => {
      setRemaining((prev) => {
        if (prev <= 1) {
          if (intervalRef.current) clearInterval(intervalRef.current);
          setRunning(false);
          setFinished(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [running, broadcastTick]);

  const handleStop = useCallback(() => {
    if (intervalRef.current) clearInterval(intervalRef.current);
    setRunning(false);
    setRemaining(0);
    setFinished(false);
  }, []);

  const handleBroadcast = useCallback((payload: BroadcastPayload) => {
    if (intervalRef.current) clearInterval(intervalRef.current);
    setMessage(payload.message ?? "Stream live");
    if (payload.auto_start) {
      const remaining = payload.adjusted_remaining;
      if (remaining <= 0) {
        setRemaining(0);
        setFinished(true);
        setRunning(false);
      } else {
        setRemaining(remaining);
        setFinished(false);
        setRunning(false);
        setBroadcastTick((t) => t + 1);
        setRunning(true);
      }
    }
  }, []);

  useTimerBroadcast("duration", handleBroadcast, handleStop, initialState.seq);

  const h = Math.floor(remaining / 3600);
  const m = Math.floor((remaining % 3600) / 60);
  const s = remaining % 60;
  const pad = (n: number) => String(n).padStart(2, "0");
  const showTimer = running || remaining > 0;

  return (
    <div className="flex min-h-screen w-full items-center justify-center">
      {finished ? (
        <h1 className="text-6xl sm:text-8xl font-bold font-display tracking-tight animate-pulse text-white drop-shadow-2xl">
          Ending...
        </h1>
      ) : showTimer ? (
        <div className="text-center">
          <h1 className="text-4xl sm:text-6xl font-bold font-display tracking-tight text-white drop-shadow-2xl mb-6">
            {message}
          </h1>
          <div className="text-7xl sm:text-9xl font-bold font-display tabular-nums text-white drop-shadow-2xl">
            {pad(h)}:{pad(m)}:{pad(s)}
          </div>
        </div>
      ) : null}
    </div>
  );
}
