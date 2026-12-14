"use client";

import { useEffect, useMemo, useState } from "react";
import type { Playlist, Song } from "@/lib/music";

function cleanArtist(artist: string) {
  return artist.replace(/\s*-\s*Topic$/i, "").trim();
}

function formatTime(seconds: number) {
  if (!Number.isFinite(seconds) || seconds < 0) return "0:00";
  return `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, "0")}`;
}

function isYouTubeTrack(url: string) {
  try {
    const parsed = new URL(url);
    return parsed.hostname === "youtu.be" || parsed.hostname.endsWith("youtube.com");
  } catch {
    return false;
  }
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

export default function NowPlayingPage() {
  const [playlists, setPlaylists] = useState<Playlist[]>([]);
  const [song, setSong] = useState<Song | null>(null);
  const [playlistName, setPlaylistName] = useState("");
  const [playing, setPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);

  useEffect(() => {
    fetch("/api/playlists", { cache: "no-store" }).then((res) => res.json()).then((data) => setPlaylists(data.playlists || [])).catch(() => setPlaylists([]));
  }, []);

  useEffect(() => {
    const poll = async () => {
      try {
        const response = await fetch("/api/music-now-playing?t=" + Date.now(), { cache: "no-store", headers: { "Cache-Control": "no-cache, no-store, must-revalidate" } });
        const { nowPlaying } = await response.json();
        if (!nowPlaying?.title || !nowPlaying?.artist) {
          setSong(null);
          setPlaylistName("");
          setPlaying(false);
          setCurrentTime(0);
          setDuration(0);
          return;
        }
        const matchingPlaylist = playlists.find((playlist) => playlist.songs.some((item) => item.title === nowPlaying.title && cleanArtist(item.artist) === nowPlaying.artist));
        const matchingSong = matchingPlaylist?.songs.find((item) => item.title === nowPlaying.title && cleanArtist(item.artist) === nowPlaying.artist) || null;
        setSong(matchingSong);
        setPlaylistName(matchingPlaylist?.name || "");
        setPlaying(Boolean(nowPlaying.playing));
        setCurrentTime(Number(nowPlaying.currentTime) || 0);
        setDuration(Number(nowPlaying.duration) || 0);
      } catch {
        // Keep the last display during transient API failures.
      }
    };
    void poll();
    const interval = window.setInterval(() => void poll(), 1000);
    return () => window.clearInterval(interval);
  }, [playlists]);

  return <main className="music-app music-player-page"><section className="player-stage"><div className="player-current"><p className="music-kicker">NOW PLAYING</p><small>{playlistName || "No playlist selected"}</small><h2>{song?.title || "No track playing"}</h2><p>{song ? cleanArtist(song.artist) : ""}</p>{song?.notes && <p className="player-song-note">{song.notes}</p>}</div>{song && <VinylDisc title={song.title} thumbnail={song.thumbnail || (isYouTubeTrack(song.url) ? getYouTubeThumbnail(song.url) : undefined)} playing={playing} />}<div className="player-timebar" aria-label={`${formatTime(currentTime)} elapsed of ${formatTime(duration)}`}><div className="player-timebar-labels"><span>{formatTime(currentTime)}</span><span>{formatTime(duration)}</span></div><div className="player-timebar-track"><div className="player-timebar-fill" style={{ width: `${duration ? Math.min(100, (currentTime / duration) * 100) : 0}%` }} /></div></div></section></main>;
}
