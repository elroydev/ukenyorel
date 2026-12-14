"use client";

import { useEffect, useRef, useState } from "react";

interface YouTubePlayer {
  playVideo(): void;
  pauseVideo(): void;
  stopVideo(): void;
  setVolume(volume: number): void;
  unMute(): void;
  getCurrentTime(): number;
  getDuration(): number;
  cueVideoById(videoId: string): void;
  loadVideoById(videoId: string): void;
}

interface YouTubeOptions {
  height: string;
  width: string;
  videoId: string;
  playerVars: { playsinline: 1; controls: 1; origin: string };
  events: {
    onReady: (event: { target: YouTubePlayer }) => void;
    onStateChange: (event: { data: number }) => void;
  };
}

interface YouTubeApi {
  Player: new (element: HTMLDivElement, options: YouTubeOptions) => YouTubePlayer;
  PlayerState: { ENDED: number };
}

declare global {
  interface Window {
    YT?: YouTubeApi;
    onYouTubeIframeAPIReady?: () => void;
  }
}

function videoIdFromUrl(raw: string) {
  try {
    const url = new URL(raw);
    if (url.hostname === "youtu.be") return url.pathname.slice(1).split("/")[0];
    if (url.hostname.endsWith("youtube.com")) return url.searchParams.get("v");
  } catch {
    return null;
  }
  return null;
}

export function YouTubeDeck({ url, playing, volume, crossfadeSeconds, onEnded, onProgress }: { url: string; playing: boolean; volume: number; crossfadeSeconds: number; onEnded: () => void; onProgress: (current: number, duration: number) => void }) {
  const videoId = videoIdFromUrl(url);
  const containerA = useRef<HTMLDivElement>(null);
  const containerB = useRef<HTMLDivElement>(null);
  const players = useRef<{ a?: YouTubePlayer; b?: YouTubePlayer }>({});
  const active = useRef<"a" | "b">("a");
  const [activeKey, setActiveKey] = useState<"a" | "b">("a");
  const currentId = useRef<string | null>(null);
  const transitionTimer = useRef<ReturnType<typeof setInterval> | null>(null);
  const onEndedRef = useRef(onEnded);
  const onProgressRef = useRef<(current: number, duration: number) => void>(() => undefined);

  useEffect(() => {
    onEndedRef.current = onEnded;
    onProgressRef.current = onProgress;
  }, [onEnded, onProgress]);

  useEffect(() => {
    if (!playing) return;
    const timer = window.setInterval(() => {
      const player = players.current[active.current];
      if (player && typeof player.getCurrentTime === "function" && typeof player.getDuration === "function") onProgressRef.current(player.getCurrentTime(), player.getDuration());
    }, 500);
    return () => window.clearInterval(timer);
  }, [playing]);

  useEffect(() => {
    if (!videoId) return;
    let cancelled = false;
    const createPlayers = () => {
      if (cancelled || !window.YT || !containerA.current || !containerB.current || players.current.a) return;
      const options = (onReady: (event: { target: YouTubePlayer }) => void, onStateChange: (event: { data: number }) => void): YouTubeOptions => ({
        height: "100%",
        width: "100%",
        videoId,
        playerVars: { playsinline: 1, controls: 1, origin: window.location.origin },
        events: { onReady, onStateChange },
      });
      players.current.a = new window.YT.Player(containerA.current, options(
        (event) => { if (typeof event.target.unMute === "function") event.target.unMute(); if (typeof event.target.setVolume === "function") event.target.setVolume(volume * 100); currentId.current = videoId; if (playing && typeof event.target.playVideo === "function") event.target.playVideo(); },
        (event) => { if (event.data === window.YT?.PlayerState.ENDED && active.current === "a") onEndedRef.current(); },
      ));
      players.current.b = new window.YT.Player(containerB.current, options(
        (event) => { if (typeof event.target.setVolume === "function") event.target.setVolume(0); },
        (event) => { if (event.data === window.YT?.PlayerState.ENDED && active.current === "b") onEndedRef.current(); },
      ));
    };

    if (window.YT) createPlayers();
    else {
      const previousReady = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = () => { previousReady?.(); createPlayers(); };
      if (!document.querySelector('script[src="https://www.youtube.com/iframe_api"]')) {
        const script = document.createElement("script");
        script.src = "https://www.youtube.com/iframe_api";
        document.body.appendChild(script);
      }
    }
    return () => { cancelled = true; };
  }, [videoId, playing, volume]);

  useEffect(() => {
    const player = players.current[active.current];
    if (!player) return;
    if (playing) {
      if (typeof player.unMute !== "function" || typeof player.setVolume !== "function" || typeof player.playVideo !== "function") return;
      player.unMute();
      player.setVolume(volume * 100);
      player.playVideo();
    } else if (typeof player.pauseVideo === "function") {
      player.pauseVideo();
    }
  }, [playing, volume]);

  useEffect(() => {
    const player = players.current[active.current];
    if (player && typeof player.setVolume === "function") player.setVolume(volume * 100);
  }, [volume]);

  useEffect(() => {
    if (!videoId || !players.current.a || !players.current.b || currentId.current === videoId) return;
    const incomingKey = active.current === "a" ? "b" : "a";
    const outgoing = players.current[active.current];
    const incoming = players.current[incomingKey];
    if (!outgoing || !incoming) return;
    const load = typeof incoming.loadVideoById === "function" ? incoming.loadVideoById.bind(incoming) : typeof incoming.cueVideoById === "function" ? incoming.cueVideoById.bind(incoming) : null;
    if (!load) return;
    load(videoId);
    currentId.current = videoId;
    if (!playing) { active.current = incomingKey; setActiveKey(incomingKey); return; }
    if (typeof incoming.setVolume !== "function" || typeof incoming.playVideo !== "function") return;
    incoming.setVolume(0);
    window.setTimeout(() => { if (typeof incoming.playVideo === "function") incoming.playVideo(); }, 250);
    const duration = Math.max(300, crossfadeSeconds * 1000);
    const started = performance.now();
    if (transitionTimer.current) clearInterval(transitionTimer.current);
    transitionTimer.current = setInterval(() => {
      const progress = Math.min(1, (performance.now() - started) / duration);
      if (typeof incoming.setVolume === "function") incoming.setVolume(progress * volume * 100);
      if (typeof outgoing.setVolume === "function") outgoing.setVolume((1 - progress) * volume * 100);
      if (progress >= 1) {
        if (transitionTimer.current) clearInterval(transitionTimer.current);
        if (typeof outgoing.stopVideo === "function") outgoing.stopVideo();
        active.current = incomingKey;
        setActiveKey(incomingKey);
      }
    }, 40);
  }, [videoId, playing, volume, crossfadeSeconds]);

  useEffect(() => () => { if (transitionTimer.current) clearInterval(transitionTimer.current); }, []);

  if (!videoId) return null;
  return <div className="youtube-deck"><div ref={containerA} className={`youtube-frame ${activeKey === "a" ? "youtube-frame-active" : ""}`} /><div ref={containerB} className={`youtube-frame ${activeKey === "b" ? "youtube-frame-active" : ""}`} /></div>;
}
