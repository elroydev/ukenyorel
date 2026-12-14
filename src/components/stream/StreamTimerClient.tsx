"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import Link from "next/link";
import { TimerDisplay } from "@/components/stream/TimerDisplay";
import { useTimerBroadcast, BroadcastPayload } from "@/components/stream/useTimerBroadcast";
import type { TimerInitialState } from "@/lib/timer-initial";

interface Props {
  initialState: TimerInitialState;
  type: "countdown" | "duration";
  defaultMessage: string;
  finishedText: string;
  headerLabel: string;
  waitingText: string;
  waitingSubtext: string;
}

export function StreamTimerClient({
  initialState,
  type,
  defaultMessage,
  finishedText,
  headerLabel,
  waitingText,
  waitingSubtext,
}: Props) {
  const [message, setMessage] = useState(initialState.message);
  const [running, setRunning] = useState(initialState.running);
  const [remaining, setRemaining] = useState(initialState.remaining);
  const [finished, setFinished] = useState(initialState.finished);
  const [broadcastActive, setBroadcastActive] = useState(initialState.active);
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
    setBroadcastActive(false);
  }, []);

  const handleBroadcast = useCallback((payload: BroadcastPayload) => {
    if (intervalRef.current) clearInterval(intervalRef.current);
    setMessage(payload.message ?? defaultMessage);
    setBroadcastActive(true);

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
  }, [defaultMessage]);

  useTimerBroadcast(type, handleBroadcast, handleStop, initialState.seq);

  const displayHours = Math.floor(remaining / 3600);
  const displayMinutes = Math.floor((remaining % 3600) / 60);
  const displaySeconds = remaining % 60;
  const showTimer = running || remaining > 0;

  return (
    <>
    <div className="liquid-bg" />
    <main className="relative z-10 flex min-h-screen flex-col">
      <header className="w-full border-b border-border/40">
        <div className="flex items-center justify-between px-6 py-5">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-primary text-sm font-bold text-on-primary font-display">
              y
            </span>
            <span className="font-semibold tracking-tight font-display">stream support</span>
          </Link>
          <div className="flex items-center gap-3">
            {broadcastActive && (
              <span className="flex items-center gap-1.5 text-xs text-success">
                <span className="h-2 w-2 rounded-full bg-success animate-pulse" />
                Live from Mission Control
              </span>
            )}
            <span className="text-xs text-muted uppercase tracking-wider">{headerLabel}</span>
          </div>
        </div>
      </header>

      <div className="mx-auto flex w-full max-w-2xl flex-1 flex-col items-center justify-center px-5 py-12">
        {finished ? (
          <div className="animate-fade-in-up w-full text-center">
            <h1 className="text-4xl sm:text-6xl font-bold tracking-tight animate-pulse">
              {finishedText}
            </h1>
            <div className="mt-10">
              <button
                onClick={handleStop}
                aria-label="Stop timer"
                className="text-muted transition-colors hover:text-foreground"
              >
                <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="12" r="10" />
                  <polyline points="12 6 12 12 16 14" />
                </svg>
              </button>
            </div>
          </div>
        ) : showTimer ? (
          <div className="animate-fade-in-up w-full text-center">
            <div className="mb-8">
              <h1 className="text-3xl sm:text-4xl font-bold tracking-tight">
                {message}
              </h1>
            </div>
            <TimerDisplay
              hours={displayHours}
              minutes={displayMinutes}
              seconds={displaySeconds}
              large
            />
            <div className="mt-10">
              <button
                onClick={handleStop}
                aria-label="Stop timer"
                className="text-muted transition-colors hover:text-foreground"
              >
                <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="12" r="10" />
                  <polyline points="12 6 12 12 16 14" />
                </svg>
              </button>
            </div>
          </div>
        ) : (
          <div className="animate-fade-in-up w-full text-center">
            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-muted">
              {waitingText}
            </h1>
            <p className="mt-3 text-sm text-muted/60">
              {waitingSubtext}
            </p>
          </div>
        )}
      </div>
    </main>
    </>
  );
}
