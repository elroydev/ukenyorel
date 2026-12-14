"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { Playlist } from "@/lib/music";
import { YouTubeDeck } from "@/components/music/YouTubeDeck";
import { SoundCloudDeck } from "@/components/music/SoundCloudDeck";
import { MusicWorkspaceNav } from "@/components/music/MusicWorkspaceNav";

function isYouTubeTrack(url: string) {
  try {
    const hostname = new URL(url).hostname;
    return hostname === "youtu.be" || hostname.endsWith("youtube.com");
  } catch {
    return false;
  }
}

function isSoundCloudTrack(url: string) {
  try {
    return new URL(url).hostname.endsWith("soundcloud.com");
  } catch {
    return false;
  }
}

function isProviderTrack(url: string) {
  return isYouTubeTrack(url) || isSoundCloudTrack(url);
}

function cleanArtist(artist: string) {
  return artist.replace(/\s*-\s*Topic$/i, "").trim();
}

function formatTime(seconds: number) {
  if (!Number.isFinite(seconds) || seconds < 0) return "0:00";
  return `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, "0")}`;
}

function getYouTubeThumbnail(url: string) {
  try {
    const parsed = new URL(url);
    const id = parsed.hostname === "youtu.be" ? parsed.pathname.slice(1).split("/")[0] : parsed.searchParams.get("v");
    return id ? `https://i.ytimg.com/vi/${id}/hqdefault.jpg` : "";
  } catch {
    return "";
  }
}

function VinylDisc({ title, thumbnail, playing }: { title: string; thumbnail?: string; playing: boolean }) {
  return <div className={`player-vinyl ${playing ? "is-playing" : ""}`} aria-label={`${title} artwork${playing ? ", playing" : ", paused"}`} role="img"><div className="player-vinyl-groove" /><div className="player-vinyl-label">{thumbnail ? <img src={thumbnail} alt="" /> : <span>YK</span>}</div><div className="player-vinyl-hole" /></div>;
}

export function MusicPlayer() {
  const [playlists, setPlaylists] = useState<Playlist[]>([]);
  const [playlistId, setPlaylistId] = useState("");
  const [activePlaylistId, setActivePlaylistId] = useState("");

  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);

  const [autoPlay, setAutoPlay] = useState(() => typeof window === "undefined" ? true : window.localStorage.getItem("music-autoplay") !== "false");
  const [volume, setVolume] = useState(0.85);
  const [scanState, setScanState] = useState("");
  const [syncState, setSyncState] = useState<"idle" | "syncing" | "synced" | "error">("idle");
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const audioA = useRef<HTMLAudioElement>(null);
  const audioB = useRef<HTMLAudioElement>(null);
  const activeAudio = useRef<"a" | "b">("a");
  const fadeTimer = useRef<ReturnType<typeof setInterval> | null>(null);
  const lastSentStateRef = useRef<string>("");
  const updateTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const selectedPlaylist = useMemo(() => playlists.find((item) => item.id === playlistId) || playlists[0], [playlists, playlistId]);
  const playlist = useMemo(() => playlists.find((item) => item.id === activePlaylistId), [playlists, activePlaylistId]);
  const song = playlist?.songs[index];

  useEffect(() => {
    // Initial load
    fetch("/api/playlists", { cache: "no-store" }).then((res) => res.json()).then((data) => {
      const next = data.playlists || [];
      const requested = new URLSearchParams(window.location.search).get("playlist");
      setPlaylists(next);
      const initialId = requested && next.some((item: Playlist) => item.id === requested) ? requested : next[0]?.id || "";
      setPlaylistId(initialId);
      setActivePlaylistId(initialId);
    });

    // Silent background refresh every 5 seconds to catch new songs added in Playlist Studio
    const refreshInterval = setInterval(() => {
      fetch("/api/playlists", { cache: "no-store" }).then((res) => res.json()).then((data) => {
        const next = data.playlists || [];
        setPlaylists(next);
      }).catch(() => {
        // Silently ignore refresh errors
      });
    }, 5000);

    return () => clearInterval(refreshInterval);
  }, []);

  useEffect(() => {
    window.localStorage.setItem("music-autoplay", String(autoPlay));
  }, [autoPlay]);

  useEffect(() => {
    // Send update when song changes OR when playlist changes (even if song is undefined)
    const currentSongId = song?.id || "";
    const stateKey = `${activePlaylistId}|${currentSongId}|${playing}|${Math.floor(currentTime)}|${Math.floor(duration)}`;
    
    if (stateKey === lastSentStateRef.current) {
      // State hasn't changed, don't send update
      return;
    }
    
    // Clear any pending update
    if (updateTimeoutRef.current) {
      clearTimeout(updateTimeoutRef.current);
    }
    
    // Debounce the update to wait for the state to stabilize
    updateTimeoutRef.current = setTimeout(() => {
      lastSentStateRef.current = stateKey;
      const data = !song
        ? { title: "", artist: "", playing: false, currentTime: 0, duration: 0 }
        : { title: song.title, artist: cleanArtist(song.artist), playing, currentTime, duration };
      
      void fetch("/api/music-now-playing", { 
        method: "POST", 
        headers: { "content-type": "application/json" }, 
        body: JSON.stringify(data) 
      }).catch(() => {
        // Silent fail
      });
    }, 150);
    
    return () => {
      if (updateTimeoutRef.current) {
        clearTimeout(updateTimeoutRef.current);
      }
    };
  }, [activePlaylistId, song, playing, currentTime, duration]);

  useEffect(() => {
    if (!song || isProviderTrack(song.url)) return;
    const audio = activeAudio.current === "a" ? audioA.current : audioB.current;
    if (!audio) return;
    audio.src = song.url;
    audio.volume = volume;
    if (playing) audio.play().catch(() => setPlaying(false));
    return () => { audio.pause(); };
  }, [song, playing, volume]);

  useEffect(() => () => { if (fadeTimer.current) clearInterval(fadeTimer.current); }, []);

  function startFade(nextPlaylist: Playlist, nextIndex: number) {
    const nextSong = nextPlaylist.songs[nextIndex];
    if (!nextSong) return;
    if (isProviderTrack(nextSong.url) || isProviderTrack(song?.url || "")) {
      setActivePlaylistId(nextPlaylist.id);
      setPlaylistId(nextPlaylist.id);
      setIndex(nextIndex);
      setPlaying(true);
      return;
    }
    const outgoing = activeAudio.current === "a" ? audioA.current : audioB.current;
    const incomingKey = activeAudio.current === "a" ? "b" : "a";
    const incoming = incomingKey === "a" ? audioA.current : audioB.current;
    if (!outgoing || !incoming) return;
    incoming.src = nextSong.url;
    incoming.volume = 0;
    incoming.play().catch(() => setPlaying(false));
    const duration = Math.max(300, nextPlaylist.crossfadeSeconds * 1000);
    const started = performance.now();
    if (fadeTimer.current) clearInterval(fadeTimer.current);
    fadeTimer.current = setInterval(() => {
      const progress = Math.min(1, (performance.now() - started) / duration);
      incoming.volume = Math.min(1, progress) * volume;
      outgoing.volume = (1 - progress) * volume;
      if (progress >= 1) {
        if (fadeTimer.current) clearInterval(fadeTimer.current);
        outgoing.pause();
        activeAudio.current = incomingKey;
        setActivePlaylistId(nextPlaylist.id);
        setPlaylistId(nextPlaylist.id);
        setIndex(nextIndex);
      }
    }, 40);
  }

  function chooseSong(nextPlaylist: Playlist, nextIndex: number, shouldPlay?: boolean) {
    if (nextPlaylist.id === activePlaylistId && nextIndex === index) return;
    // Clear any active fade when manually selecting a song
    if (fadeTimer.current) {
      clearInterval(fadeTimer.current);
      fadeTimer.current = null;
      // Stop both audio elements to ensure clean playback
      if (audioA.current) audioA.current.pause();
      if (audioB.current) audioB.current.pause();
    }
    // If shouldPlay is not explicitly set, preserve current playing state
    const nextShouldPlay = shouldPlay !== undefined ? shouldPlay : playing;
    // Only crossfade if currently playing (transitioning between tracks)
    // Don't crossfade when starting from paused state
    if (playing && nextPlaylist.crossfadeSeconds > 0) startFade(nextPlaylist, nextIndex);
    else { setActivePlaylistId(nextPlaylist.id); setPlaylistId(nextPlaylist.id); setIndex(nextIndex); setPlaying(nextShouldPlay); }
  }

  function next(fromEnded = false) {
    if (!playlist?.songs.length) return;
    const nextIndex = index + 1 < playlist.songs.length ? index + 1 : 0;
    chooseSong(playlist, nextIndex, fromEnded ? autoPlay : true);
  }

  function previous() { if (playlist) chooseSong(playlist, index > 0 ? index - 1 : playlist.songs.length - 1); }
  function toggle() {
    if (song && isProviderTrack(song.url)) {
      setPlaying((current) => !current);
      return;
    }
    const audio = activeAudio.current === "a" ? audioA.current : audioB.current;
    if (!audio || !song) return;
    if (playing) { audio.pause(); setPlaying(false); } else { audio.play().then(() => setPlaying(true)).catch(() => setPlaying(false)); }
  }

  async function syncNowPlaying() {
    setSyncState("syncing");
    try {
      const response = await fetch("/api/music-now-playing", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(!song
          ? { title: "", artist: "", playing: false, currentTime: 0, duration: 0 }
          : { title: song.title, artist: cleanArtist(song.artist), playing, currentTime, duration }),
      });
      setSyncState(response.ok ? "synced" : "error");
    } catch {
      setSyncState("error");
    }
  }

  async function scanCurrentPlayback() {
    if (!playlist || !song || !navigator.mediaDevices?.getDisplayMedia) {
      setScanState("Tab audio capture is not supported in this browser.");
      return;
    }
    setScanState("Select this browser tab and share its audio…");
    try {
      const stream = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: true });
      if (!stream.getAudioTracks().length) throw new Error("No tab audio was shared.");
      const recorder = new MediaRecorder(stream, MediaRecorder.isTypeSupported("audio/webm") ? { mimeType: "audio/webm" } : undefined);
      const chunks: Blob[] = [];
      recorder.ondataavailable = (event) => { if (event.data.size) chunks.push(event.data); };
      recorder.onstop = async () => {
        stream.getTracks().forEach((track) => track.stop());
        setScanState("Sending a 12-second sample to AudD…");
        const form = new FormData();
        form.append("file", new Blob(chunks, { type: recorder.mimeType || "audio/webm" }), "playback-scan.webm");
        const response = await fetch("/api/copyright-detection/upload", { method: "POST", body: form });
        const result = await response.json();
        if (!response.ok) return setScanState(result.error || "The playback scan failed.");
        const updated = { ...song, copyrightStatus: result.status, detectionNote: result.note, detectionHistory: [...(song.detectionHistory || []), { provider: result.provider || "audd-audio-capture", status: result.status, note: result.note, confidence: result.confidence ?? null, checkedAt: new Date().toISOString() }] };
        const updatedPlaylist = { ...playlist, songs: playlist.songs.map((item) => item.id === song.id ? updated : item) };
        setPlaylists((current) => current.map((item) => item.id === playlist.id ? updatedPlaylist : item));
        await fetch("/api/playlists", { method: "PUT", headers: { "content-type": "application/json" }, body: JSON.stringify(updatedPlaylist) });
        setScanState(result.note);
      };
      recorder.start();
      window.setTimeout(() => { if (recorder.state === "recording") recorder.stop(); }, 12000);
    } catch (error) {
      setScanState(error instanceof Error ? error.message : "The playback scan was cancelled.");
    }
  }

  return (
    <main className="music-app music-player-page">
      <header className="music-topbar"><div><p className="music-eyebrow">Stream Support / live player</p><h1>On air</h1></div><MusicWorkspaceNav /></header>
      <section className="player-stage"><p className="music-kicker">PLAYBACK ENGINE</p>{song && <VinylDisc title={song.title} thumbnail={song.thumbnail || (isYouTubeTrack(song.url) ? getYouTubeThumbnail(song.url) : undefined)} playing={playing} />}<div className="player-current"><small>{playlist?.name || "No playlist selected"}</small><h2>{song?.title || "Choose a playlist"}</h2><p>{song ? cleanArtist(song.artist) : "Your cleared tracks will appear here."}</p>{song?.notes && <p className="player-song-note">{song.notes}</p>}</div>{song && isYouTubeTrack(song.url) && <YouTubeDeck url={song.url} playing={playing} volume={volume} crossfadeSeconds={playlist?.crossfadeSeconds || 0} onEnded={() => next(true)} onProgress={(current, total) => { setCurrentTime(current); setDuration(total); }} />}{song && isSoundCloudTrack(song.url) && <SoundCloudDeck url={song.url} playing={playing} volume={volume} onEnded={() => next(true)} onProgress={(current, total) => { setCurrentTime(current); setDuration(total); }} />}<div className="player-timebar" aria-label={`${formatTime(currentTime)} elapsed of ${formatTime(duration)}`}><div className="player-timebar-labels"><span>{formatTime(currentTime)}</span><span>{formatTime(duration)}</span></div><div className="player-timebar-track"><div className="player-timebar-fill" style={{ width: `${duration ? Math.min(100, (currentTime / duration) * 100) : 0}%` }} /></div></div><div className="player-controls"><button onClick={previous} aria-label="Previous track">↶</button><button className="player-play" onClick={toggle} aria-label={playing ? "Pause" : "Play"}>{playing ? "Ⅱ" : "▶"}</button><button onClick={() => next()} aria-label="Next track">↷</button></div><div className="player-toolbar"><label>Playlist<select value={playlistId} onChange={(e) => { setPlaylistId(e.target.value); }}>{playlists.map((item) => <option value={item.id} key={item.id}>{item.name}</option>)}</select></label><label className="player-autoplay-toggle"><input type="checkbox" checked={autoPlay} onChange={(event) => setAutoPlay(event.target.checked)} /><span>Autoplay</span></label><label>Volume<input type="range" min="0" max="1" step="0.01" value={volume} onChange={(e) => setVolume(Number(e.target.value))} /></label><span>{playlist?.crossfadeSeconds || 0}s crossfade</span><button className="music-button music-button-teal music-button-small" onClick={scanCurrentPlayback} disabled={Boolean(scanState && scanState.includes("…"))}>{scanState && scanState.includes("…") ? "Scanning…" : "Scan current audio"}</button><button className="music-button music-button-small" onClick={() => void syncNowPlaying()} disabled={syncState === "syncing"}>{syncState === "syncing" ? "Syncing…" : syncState === "synced" ? "Now playing synced" : syncState === "error" ? "Sync failed" : "Sync now playing"}</button></div>{scanState && <p className="player-scan-status">{scanState}</p>}</section><section className="player-queue"><div className="music-section-label"><span>Queue</span><strong>{String(playlist?.songs.length || 0).padStart(2, "0")}</strong></div>{selectedPlaylist?.songs.map((item, itemIndex) => <button className={`player-queue-item ${item.id === song?.id ? "current" : ""}`} key={item.id} onClick={() => chooseSong(selectedPlaylist, itemIndex)}><span>{String(itemIndex + 1).padStart(2, "0")}</span><strong>{item.title}</strong><small>{item.artist}</small></button>)}</section><audio ref={audioA} onEnded={() => next(true)} onTimeUpdate={(event) => { setCurrentTime(event.currentTarget.currentTime); setDuration(event.currentTarget.duration || 0); }} onLoadedMetadata={(event) => setDuration(event.currentTarget.duration || 0)} /><audio ref={audioB} /></main>
  );
}
