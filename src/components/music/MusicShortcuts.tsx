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
        p: "/QAM1.105.mp3",
        b: "/Boom-Awks.mp3",
        e: "/Explosion.mp3",
        g: "/Glitch.mp3",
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
      if (key === "m") {
        event.preventDefault();
        router.push("/1749767499d28f84");
        return;
      }
      if (key !== "p" && key !== "l") return;

      event.preventDefault();
      router.push(key === "p" ? "/playlists" : "/player");
    }

    window.addEventListener("keydown", handleShortcut);
    return () => window.removeEventListener("keydown", handleShortcut);
  }, [router]);

  return null;
}
