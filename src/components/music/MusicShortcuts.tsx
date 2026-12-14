"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";

export function MusicShortcuts() {
  const router = useRouter();
  const oneShotAudio = useRef<Record<string, HTMLAudioElement>>({});

  useEffect(() => {
    function handleShortcut(event: KeyboardEvent) {
      const key = event.key.toLowerCase();
      const target = event.target as HTMLElement | null;
      const isEditing = target?.matches("input, textarea, select, [contenteditable=\"true\"]");

      const soundByKey: Record<string, string> = {
        "1": "/QAM1.105.mp3",
        "2": "/Boom-Awks.mp3",
        "3": "/Explosion.mp3",
        "4": "/Glitch.mp3",
      };
      const soundPath = soundByKey[key];
      if (soundPath && !event.repeat && !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey && !isEditing) {
        event.preventDefault();
        const audio = oneShotAudio.current[key] || new Audio(soundPath);
        oneShotAudio.current[key] = audio;
        audio.loop = false;
        audio.currentTime = 0;
        void audio.play().catch(() => undefined);
        return;
      }

      if ((!event.ctrlKey && !event.metaKey) || !event.shiftKey || event.altKey) return;
      const routeByKey: Record<string, string> = {
        y: "/ops-4f8c2b9e1d",
        u: "/playlists",
        x: "/player",
      };
      const route = routeByKey[key];
      if (!route) return;

      event.preventDefault();
      router.push(route);
    }

    window.addEventListener("keydown", handleShortcut);
    return () => window.removeEventListener("keydown", handleShortcut);
  }, [router]);

  return null;
}
