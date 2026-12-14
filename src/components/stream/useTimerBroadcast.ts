"use client";

import { useEffect, useRef, useState } from "react";

export interface BroadcastPayload {
  type: "countdown" | "duration";
  hours: number;
  minutes: number;
  seconds: number;
  message?: string;
  auto_start: boolean;
  stop?: boolean;
  broadcast_at: string;
  seq: number;
  adjusted_remaining: number; // total seconds minus elapsed since broadcast
}

/**
 * Polls for timer broadcasts from mission control.
 * When a new broadcast is detected (seq changes), calls onBroadcast
 * with the payload. The receiving page can then apply the settings
 * and optionally auto-start. If the payload has stop: true, the
 * onStop callback is invoked instead.
 */
export function useTimerBroadcast(
  type: "countdown" | "duration",
  onBroadcast: (payload: BroadcastPayload) => void,
  onStop?: () => void,
  initialSeq?: number,
) {
  const lastSeq = useRef<number>(initialSeq ?? 0);
  const [active, setActive] = useState(false);

  useEffect(() => {
    const poll = async () => {
      try {
        const res = await fetch(`/api/timer-broadcast?type=${type}`, { cache: "no-store" });
        const data = await res.json();
        const broadcast = data.broadcast as BroadcastPayload | null;

        if (broadcast && broadcast.seq > lastSeq.current) {
          lastSeq.current = broadcast.seq;

          // Ignore broadcasts older than 12 hours
          const ageMs = Date.now() - new Date(broadcast.broadcast_at).getTime();
          if (ageMs > 12 * 60 * 60 * 1000) {
            return;
          }

          if (broadcast.stop) {
            setActive(false);
            onStop?.();
          } else {
            // Calculate remaining time accounting for elapsed since broadcast
            const total = broadcast.hours * 3600 + broadcast.minutes * 60 + broadcast.seconds;
            const elapsedSec = Math.floor(ageMs / 1000);
            broadcast.adjusted_remaining = Math.max(0, total - elapsedSec);
            setActive(true);
            onBroadcast(broadcast);
          }
        }
      } catch {
        // Silent fail — polling continues
      }
    };

    // Poll immediately, then every 2 seconds
    poll();
    const interval = setInterval(poll, 2000);

    return () => clearInterval(interval);
  }, [type, onBroadcast, onStop]);
}
