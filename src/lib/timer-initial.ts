import { getTimerBroadcast, TimerBroadcast } from "@/lib/db";

export interface TimerInitialState {
  message: string;
  remaining: number;
  running: boolean;
  finished: boolean;
  active: boolean;
  seq: number;
}

/** Compute the initial timer state from the latest broadcast, server-side.
 *  Mirrors the logic in useTimerBroadcast so the page renders correctly
 *  on first load — even in embedded browsers (Meld Studio, OBS) where the
 *  client-side fetch may fail. */
export async function getInitialTimerState(
  type: "countdown" | "duration",
  defaultMessage: string,
): Promise<TimerInitialState> {
  const idle: TimerInitialState = {
    message: defaultMessage,
    remaining: 0,
    running: false,
    finished: false,
    active: false,
    seq: 0,
  };

  try {
    const broadcast = await getTimerBroadcast(type);
    if (!broadcast) return idle;

    // Ignore broadcasts older than 12 hours
    const ageMs = Date.now() - new Date(broadcast.broadcast_at).getTime();
    if (ageMs > 12 * 60 * 60 * 1000) return idle;

    if (broadcast.stop) {
      return { ...idle, seq: broadcast.seq };
    }

    const message = broadcast.message ?? defaultMessage;
    const total = broadcast.hours * 3600 + broadcast.minutes * 60 + broadcast.seconds;
    const elapsedSec = Math.floor(ageMs / 1000);
    const adjustedRemaining = Math.max(0, total - elapsedSec);

    if (broadcast.auto_start) {
      if (adjustedRemaining <= 0) {
        return { message, remaining: 0, running: false, finished: true, active: true, seq: broadcast.seq };
      }
      return { message, remaining: adjustedRemaining, running: true, finished: false, active: true, seq: broadcast.seq };
    }

    return { message, remaining: 0, running: false, finished: false, active: true, seq: broadcast.seq };
  } catch {
    return idle;
  }
}

/** Re-derive remaining seconds from a broadcast at render time. */
export function computeRemaining(broadcast: TimerBroadcast): number {
  const total = broadcast.hours * 3600 + broadcast.minutes * 60 + broadcast.seconds;
  const ageMs = Date.now() - new Date(broadcast.broadcast_at).getTime();
  const elapsedSec = Math.floor(ageMs / 1000);
  return Math.max(0, total - elapsedSec);
}
