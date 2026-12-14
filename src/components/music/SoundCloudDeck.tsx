"use client";

import { useEffect, useRef } from "react";

interface SoundCloudWidget {
  bind(event: string, callback: () => void): void;
  play(): void;
  pause(): void;
  setVolume(volume: number): void;
  getPosition(callback: (position: number) => void): void;
  getDuration(callback: (duration: number) => void): void;
}

interface SoundCloudApi {
  Widget: (iframe: HTMLIFrameElement) => SoundCloudWidget;
  Events: { READY: string; FINISH: string };
}

declare global { interface Window { SC?: SoundCloudApi } }

export function SoundCloudDeck({ url, playing, volume, onEnded, onProgress }: { url: string; playing: boolean; volume: number; onEnded: () => void; onProgress: (current: number, duration: number) => void }) {
  const iframe = useRef<HTMLIFrameElement>(null);
  const widget = useRef<SoundCloudWidget | null>(null);
  const playingRef = useRef(playing);
  const volumeRef = useRef(volume);
  const onEndedRef = useRef(onEnded);
  const onProgressRef = useRef(onProgress);
  useEffect(() => { playingRef.current = playing; }, [playing]);
  useEffect(() => { volumeRef.current = volume; }, [volume]);
  useEffect(() => { onEndedRef.current = onEnded; onProgressRef.current = onProgress; }, [onEnded, onProgress]);

  useEffect(() => {
    if (!playing || !widget.current) return;
    const timer = window.setInterval(() => {
      widget.current?.getPosition((position) => widget.current?.getDuration((duration) => onProgressRef.current(position / 1000, duration / 1000)));
    }, 500);
    return () => window.clearInterval(timer);
  }, [playing]);

  useEffect(() => {
    let cancelled = false;
    const connect = () => {
      if (cancelled || !window.SC || !iframe.current) return;
      widget.current = window.SC.Widget(iframe.current);
      widget.current.bind(window.SC.Events.READY, () => {
        widget.current?.setVolume(volumeRef.current * 100);
        if (playingRef.current) widget.current?.play();
      });
      widget.current.bind(window.SC.Events.FINISH, () => onEndedRef.current());
    };
    if (window.SC) connect();
    else {
      const script = document.createElement("script");
      script.src = "https://w.soundcloud.com/player/api.js";
      script.onload = connect;
      document.body.appendChild(script);
    }
    return () => { cancelled = true; widget.current = null; };
  }, [url]);

  useEffect(() => {
    if (playing) { widget.current?.setVolume(volume * 100); widget.current?.play(); }
    else widget.current?.pause();
  }, [playing, volume]);

  useEffect(() => { widget.current?.setVolume(volume * 100); }, [volume]);

  const embedUrl = `https://w.soundcloud.com/player/?url=${encodeURIComponent(url)}&color=%23bb0300&auto_play=false&hide_related=true&show_comments=false&show_user=true&show_reposts=false&visual=true`;
  return <div className="soundcloud-deck"><iframe ref={iframe} title="SoundCloud player" src={embedUrl} allow="autoplay" /></div>;
}
