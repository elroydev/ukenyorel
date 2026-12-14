"use client";

import { usePathname } from "next/navigation";
import { MusicPlayer } from "@/components/music/MusicPlayer";

export function MusicPlayerShell() {
  const pathname = usePathname();
  if (pathname.startsWith("/obs/") || pathname === "/now-playing") return null;

  const visible = pathname === "/player";
  return <div className={visible ? "persistent-player-visible" : "persistent-player-hidden"}><MusicPlayer /></div>;
}
