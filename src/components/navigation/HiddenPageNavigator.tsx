"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";

const MISSION_CONTROL_ROUTE = "/1749767499d28f84";
const PLAYLIST_ROUTE = "/playlists";
const TAP_WINDOW_MS = 700;
const HOLD_MS = 650;
const MINIMUM_TAPS = 3;

export function HiddenPageNavigator() {
  const router = useRouter();
  const tapTimes = useRef<number[]>([]);
  const routeTimer = useRef<number | null>(null);
  const holdTimer = useRef<number | null>(null);
  const holdTarget = useRef<EventTarget | null>(null);

  useEffect(() => {
    function isIgnoredTarget(target: EventTarget | null) {
      return target instanceof HTMLElement && Boolean(target.closest("button, a, input, textarea, select, [role=button]"));
    }

    function clearTimers() {
      if (routeTimer.current !== null) window.clearTimeout(routeTimer.current);
      if (holdTimer.current !== null) window.clearTimeout(holdTimer.current);
      routeTimer.current = null;
      holdTimer.current = null;
    }

    function handlePointerDown(event: PointerEvent) {
      if (event.pointerType !== "touch" || isIgnoredTarget(event.target)) return;
      const now = Date.now();
      const recentTaps = tapTimes.current.filter((time) => now - time < TAP_WINDOW_MS);
      if (recentTaps.length !== MINIMUM_TAPS) return;

      holdTarget.current = event.target;
      if (routeTimer.current !== null) window.clearTimeout(routeTimer.current);
      holdTimer.current = window.setTimeout(() => {
        tapTimes.current = [];
        clearTimers();
        router.push(PLAYLIST_ROUTE);
      }, HOLD_MS);
    }

    function handlePointerUp(event: PointerEvent) {
      if (event.pointerType !== "touch" || isIgnoredTarget(event.target)) return;
      if (holdTimer.current !== null && holdTarget.current === event.target) {
        window.clearTimeout(holdTimer.current);
        holdTimer.current = null;
      }

      const now = Date.now();
      const recentTaps = tapTimes.current.filter((time) => now - time < TAP_WINDOW_MS);
      recentTaps.push(now);
      tapTimes.current = recentTaps;
      if (routeTimer.current !== null) window.clearTimeout(routeTimer.current);

      routeTimer.current = window.setTimeout(() => {
        const tapCount = tapTimes.current.length;
        tapTimes.current = [];
        routeTimer.current = null;
        if (tapCount >= MINIMUM_TAPS) router.push(MISSION_CONTROL_ROUTE);
      }, TAP_WINDOW_MS);
    }

    window.addEventListener("pointerdown", handlePointerDown);
    window.addEventListener("pointerup", handlePointerUp);
    window.addEventListener("pointercancel", handlePointerUp);
    return () => {
      window.removeEventListener("pointerdown", handlePointerDown);
      window.removeEventListener("pointerup", handlePointerUp);
      window.removeEventListener("pointercancel", handlePointerUp);
      clearTimers();
    };
  }, [router]);

  return null;
}
