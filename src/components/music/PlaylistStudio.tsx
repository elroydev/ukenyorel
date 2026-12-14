"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import type { CopyrightStatus, Playlist, Song } from "@/lib/music";
import { AppToast } from "@/components/ui/AppToast";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { MusicWorkspaceNav } from "@/components/music/MusicWorkspaceNav";

const statusLabel: Record<CopyrightStatus, string> = {
  pending: "Needs review",
  clear: "Clear to use",
  flagged: "Copyright match",
  unavailable: "Unavailable",
};

function cleanArtist(artist: string) {
  return artist.replace(/\s*-\s*Topic$/i, "").trim();
}

function StatusPill({ status }: { status: CopyrightStatus }) {
  return <span className={`music-status music-status-${status}`}>{statusLabel[status]}</span>;
}

export function PlaylistStudio() {
  const [playlists, setPlaylists] = useState<Playlist[]>([]);
  const [selectedId, setSelectedId] = useState("");
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState("");
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [newPlaylist, setNewPlaylist] = useState({ name: "", description: "" });
  const [songDraft, setSongDraft] = useState({ title: "", artist: "", url: "", thumbnail: "", provider: "audio" as const, duration: undefined as number | undefined });
  const [scanDraft, setScanDraft] = useState({ title: "", artist: "", url: "", thumbnail: "", provider: "audio" as const, duration: undefined as number | undefined });
  const [scanState, setScanState] = useState<{ status?: CopyrightStatus; note?: string; confidence?: number | null } | null>(null);
  const [metadataLoading, setMetadataLoading] = useState<"manual" | "scan" | "">("");
  const [autosaveState, setAutosaveState] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [draggedPlaylistId, setDraggedPlaylistId] = useState<string | null>(null);
  const [draggedSongId, setDraggedSongId] = useState<string | null>(null);
  const [selectedSongIds, setSelectedSongIds] = useState<string[]>([]);
  const loadedRef = useRef(false);

  const selected = useMemo(() => playlists.find((playlist) => playlist.id === selectedId) || playlists[0], [playlists, selectedId]);
  const selectedSongCount = selectedSongIds.length;
  const allSongsSelected = Boolean(selected?.songs.length) && selectedSongIds.length === selected.songs.length;

  const selectPlaylist = (id: string) => {
    setSelectedId(id);
    setSelectedSongIds([]);
  };

  useEffect(() => {
    fetch("/api/playlists", { cache: "no-store" })
      .then((response) => response.json())
      .then((data) => {
        const next = data.playlists || [];
        setPlaylists(next);
        setSelectedId(next[0]?.id || "");
        loadedRef.current = true;
      })
      .catch(() => setNotice("Could not load playlists."))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (!loadedRef.current) return;
    setAutosaveState("saving");
    const timer = window.setTimeout(async () => {
      const response = await fetch("/api/playlists", { method: "PUT", headers: { "content-type": "application/json" }, body: JSON.stringify({ playlists }) });
      setAutosaveState(response.ok ? "saved" : "error");
    }, 650);
    return () => window.clearTimeout(timer);
  }, [playlists]);

  async function createPlaylist(event: React.FormEvent) {
    event.preventDefault();
    if (!newPlaylist.name.trim()) return;
    const response = await fetch("/api/playlists", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(newPlaylist) });
    const data = await response.json();
    if (!response.ok) return setNotice(data.error || "Could not create playlist.");
    setPlaylists((current) => [...current, data.playlist]);
    selectPlaylist(data.playlist.id);
    setNewPlaylist({ name: "", description: "" });
  }

  async function deletePlaylist() {
    if (!selected) return;
    const response = await fetch(`/api/playlists?id=${selected.id}`, { method: "DELETE" });
    if (!response.ok) return setNotice("Could not delete playlist.");
    const next = playlists.filter((item) => item.id !== selected.id);
    setPlaylists(next);
    setSelectedId(next[0]?.id || "");
    setConfirmDelete(false);
  }

  function updateSelected(patch: Partial<Playlist>) {
    if (!selected) return;
    setPlaylists((current) => current.map((item) => item.id === selected.id ? { ...item, ...patch } : item));
  }

  function reorderPlaylists(targetId: string) {
    if (!draggedPlaylistId || draggedPlaylistId === targetId) return;
    setPlaylists((current) => {
      const sourceIndex = current.findIndex((item) => item.id === draggedPlaylistId);
      const targetIndex = current.findIndex((item) => item.id === targetId);
      if (sourceIndex < 0 || targetIndex < 0) return current;
      const next = [...current];
      const [moved] = next.splice(sourceIndex, 1);
      next.splice(targetIndex, 0, moved);
      return next;
    });
    setDraggedPlaylistId(null);
  }

  function reorderSongs(targetId: string) {
    if (!selected || !draggedSongId || draggedSongId === targetId) return;
    const sourceIndex = selected.songs.findIndex((item) => item.id === draggedSongId);
    const targetIndex = selected.songs.findIndex((item) => item.id === targetId);
    if (sourceIndex < 0 || targetIndex < 0) return;
    const next = [...selected.songs];
    const [moved] = next.splice(sourceIndex, 1);
    next.splice(targetIndex, 0, moved);
    updateSelected({ songs: next });
    setDraggedSongId(null);
  }

  function addSong(song: Song) {
    if (!selected) return;
    updateSelected({ songs: [...selected.songs, song] });
    setSongDraft({ title: "", artist: "", url: "", thumbnail: "", provider: "audio", duration: undefined });
    setScanDraft({ title: "", artist: "", url: "", thumbnail: "", provider: "audio", duration: undefined });
    setScanState(null);
  }

  function moveSong(index: number, direction: -1 | 1) {
    if (!selected) return;
    const next = [...selected.songs];
    const target = index + direction;
    if (target < 0 || target >= next.length) return;
    [next[index], next[target]] = [next[target], next[index]];
    updateSelected({ songs: next });
  }

  async function moveSongToPlaylist(songId: string, targetPlaylistId: string) {
    if (!selected || selected.id === targetPlaylistId) return;
    const song = selected.songs.find((item) => item.id === songId);
    const target = playlists.find((item) => item.id === targetPlaylistId);
    if (!song || !target) return;
    const nextPlaylists = playlists.map((item) => {
      if (item.id === selected.id) return { ...item, songs: item.songs.filter((itemSong) => itemSong.id !== songId) };
      if (item.id === targetPlaylistId) return { ...item, songs: [...item.songs, song] };
      return item;
    });
    setPlaylists(nextPlaylists);
    setAutosaveState("saving");
    const response = await fetch("/api/playlists", { method: "PUT", headers: { "content-type": "application/json" }, body: JSON.stringify({ playlists: nextPlaylists }) });
    setAutosaveState(response.ok ? "saved" : "error");
  }

  function toggleSongSelection(songId: string) {
    setSelectedSongIds((current) => current.includes(songId) ? current.filter((id) => id !== songId) : [...current, songId]);
  }

  function toggleAllSongs() {
    if (!selected) return;
    setSelectedSongIds(allSongsSelected ? [] : selected.songs.map((song) => song.id));
  }

  function removeSelectedSongs() {
    if (!selectedSongCount || !selected) return;
    const selectedIds = new Set(selectedSongIds);
    updateSelected({ songs: selected.songs.filter((song) => !selectedIds.has(song.id)) });
    setSelectedSongIds([]);
  }

  async function moveSelectedSongsToPlaylist(targetPlaylistId: string) {
    if (!selected || !selectedSongCount || !targetPlaylistId || targetPlaylistId === selected.id) return;
    const selectedIds = new Set(selectedSongIds);
    const movedSongs = selected.songs.filter((song) => selectedIds.has(song.id));
    const nextPlaylists = playlists.map((playlist) => {
      if (playlist.id === selected.id) return { ...playlist, songs: playlist.songs.filter((song) => !selectedIds.has(song.id)) };
      if (playlist.id === targetPlaylistId) return { ...playlist, songs: [...playlist.songs, ...movedSongs] };
      return playlist;
    });
    setPlaylists(nextPlaylists);
    setSelectedSongIds([]);
    setAutosaveState("saving");
    const response = await fetch("/api/playlists", { method: "PUT", headers: { "content-type": "application/json" }, body: JSON.stringify({ playlists: nextPlaylists }) });
    setAutosaveState(response.ok ? "saved" : "error");
  }

  function exportPlaylistCsv() {
    if (!selected) return;
    const escape = (value: unknown) => `"${String(value ?? "").replace(/"/g, '""')}"`;
    const rows = [
      ["Playlist", "Position", "Title", "Artist", "URL", "Status", "Notes"],
      ...selected.songs.map((song, index) => [selected.name, index + 1, song.title, cleanArtist(song.artist), song.url, statusLabel[song.copyrightStatus], song.notes || ""]),
    ];
    const csv = rows.map((row) => row.map(escape).join(",")).join("\n");
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    link.download = `${selected.name.toLowerCase().replace(/[^a-z0-9]+/g, "-") || "playlist"}.csv`;
    link.click();
    URL.revokeObjectURL(link.href);
  }

  async function hydrateMetadata(kind: "manual" | "scan", url: string) {
    if (!url.trim()) return;
    setMetadataLoading(kind);
    const response = await fetch("/api/music-metadata", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ url }) });
    const data = await response.json().catch(() => null);
    if (response.ok && data) {
      if (kind === "manual") setSongDraft((current) => ({ ...current, title: current.title || data.title || "", artist: current.artist || data.artist || "", thumbnail: current.thumbnail || data.thumbnail || "", provider: data.source || current.provider, duration: current.duration || data.duration }));
      else setScanDraft((current) => ({ ...current, title: current.title || data.title || "", artist: current.artist || data.artist || "", thumbnail: current.thumbnail || data.thumbnail || "", provider: data.source || current.provider, duration: current.duration || data.duration }));
    }
    setMetadataLoading("");
  }

  async function detectSong(event: React.FormEvent) {
    event.preventDefault();
    setScanState(null);
    const response = await fetch("/api/copyright-detection", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(scanDraft) });
    const data = await response.json();
    if (!response.ok) return setNotice(data.error || "Detection failed.");
    setScanState(data);
  }

  const scannedSong = scanState?.status === "clear" ? {
    id: crypto.randomUUID(), title: scanDraft.title || "Untitled track", artist: scanDraft.artist || "Unknown artist", url: scanDraft.url, thumbnail: scanDraft.thumbnail || undefined, provider: scanDraft.provider, duration: scanDraft.duration,
    copyrightStatus: "clear" as const, detectionNote: scanState.note, detectionHistory: [{ provider: "configured", status: "clear" as const, note: scanState.note || "Cleared by provider", confidence: scanState.confidence, checkedAt: new Date().toISOString() }], addedAt: new Date().toISOString(),
  } : null;

  if (loading) return <div className="music-loading">Loading studio…</div>;

  return (
    <main className="music-app">
      <header className="music-topbar">
        <div><p className="music-eyebrow">Stream Support / music desk</p><h1>Playlist studio</h1></div>
        <MusicWorkspaceNav />
      </header>
      <section className="music-hero"><div><h2>Build the night,<br /><em>one track at a time.</em></h2></div></section>
      {notice && <AppToast message={notice} tone="error" onDismiss={() => setNotice("")} />}
      {confirmDelete && selected && <ConfirmDialog title={`Delete “${selected.name}”?`} message="This removes the playlist and its saved song order. This action cannot be undone." confirmLabel="Delete playlist" onCancel={() => setConfirmDelete(false)} onConfirm={() => void deletePlaylist()} />}
      <div className="music-layout">
        <aside className="music-sidebar">
          <div className="music-section-label"><span>Playlists</span><strong>{playlists.length.toString().padStart(2, "0")}</strong></div>
          <div className="music-playlist-list">{playlists.map((playlist) => <button key={playlist.id} draggable onDragStart={() => setDraggedPlaylistId(playlist.id)} onDragOver={(event) => event.preventDefault()} onDrop={() => reorderPlaylists(playlist.id)} className={playlist.id === selected?.id ? "selected" : ""} onClick={() => selectPlaylist(playlist.id)}><span className="music-drag-grip" aria-hidden="true">⠿</span><span>{playlist.name}</span><small>{playlist.songs.length.toString().padStart(2, "0")} tracks</small></button>)}</div>
          <form className="music-create" onSubmit={createPlaylist}><input placeholder="New playlist name" value={newPlaylist.name} onChange={(e) => setNewPlaylist({ ...newPlaylist, name: e.target.value })} /><input placeholder="Short description" value={newPlaylist.description} onChange={(e) => setNewPlaylist({ ...newPlaylist, description: e.target.value })} /><button className="music-button music-button-small">+ Create playlist</button></form>
        </aside>
        <section className="music-workspace">
          {!selected ? <div className="music-empty"><span>✦</span><h3>Start a playlist</h3><p>Create your first playlist in the left rail.</p></div> : <>
            <div className="music-workspace-head"><div><input className="music-title-input" value={selected.name} onChange={(e) => updateSelected({ name: e.target.value })} /><input className="music-description-input" value={selected.description} onChange={(e) => updateSelected({ description: e.target.value })} placeholder="Add a description…" /></div><div className="music-actions"><span className={`music-autosave music-autosave-${autosaveState}`}>{autosaveState === "saving" || autosaveState === "error" ? "Saving" : "Saved"}</span><button className="music-button music-button-ghost" onClick={() => setConfirmDelete(true)}>Delete</button></div></div>
            <div className="music-settings"><label><span>Crossfade</span><strong>{selected.crossfadeSeconds}s</strong><input type="range" min="0" max="12" value={selected.crossfadeSeconds} onChange={(e) => updateSelected({ crossfadeSeconds: Number(e.target.value) })} /></label><div className="music-settings-actions"><button className="music-button music-button-ghost" onClick={exportPlaylistCsv}>Export CSV</button><Link className="music-button music-button-ghost" href={`/player?playlist=${selected.id}`}>Open player ↗</Link></div></div>
            <div className="music-columns"><div className="music-card"><div className="music-card-head"><div><p className="music-eyebrow">01 / Add manually</p><h3>Add a track</h3></div></div><form className="music-form" onSubmit={(e) => { e.preventDefault(); if (songDraft.url.trim()) addSong({ id: crypto.randomUUID(), title: songDraft.title || "Untitled track", artist: songDraft.artist || "Unknown artist", url: songDraft.url, thumbnail: songDraft.thumbnail || undefined, provider: songDraft.provider, duration: songDraft.duration, copyrightStatus: "pending", detectionNote: "Added manually — review before broadcast.", addedAt: new Date().toISOString() }); }}><input placeholder="Track title" value={songDraft.title} onChange={(e) => setSongDraft({ ...songDraft, title: e.target.value })} /><input placeholder="Artist / source" value={songDraft.artist} onChange={(e) => setSongDraft({ ...songDraft, artist: e.target.value })} /><input required type="url" placeholder="https://…/track.mp3" value={songDraft.url} onChange={(e) => setSongDraft({ ...songDraft, url: e.target.value })} onBlur={() => void hydrateMetadata("manual", songDraft.url)} /><button className="music-button">{metadataLoading === "manual" ? "Reading link…" : "Add to playlist"}</button></form></div>
              <div className="music-card music-card-accent"><div className="music-card-head"><div><p className="music-eyebrow">02 / Screen first</p><h3>Copyright check</h3></div></div><form className="music-form" onSubmit={detectSong}><input placeholder="Track title" value={scanDraft.title} onChange={(e) => setScanDraft({ ...scanDraft, title: e.target.value })} /><input placeholder="Artist / source" value={scanDraft.artist} onChange={(e) => setScanDraft({ ...scanDraft, artist: e.target.value })} /><input required type="url" placeholder="https://…/track.mp3" value={scanDraft.url} onChange={(e) => setScanDraft({ ...scanDraft, url: e.target.value })} onBlur={() => void hydrateMetadata("scan", scanDraft.url)} /><button className="music-button music-button-teal">{metadataLoading === "scan" ? "Reading link…" : "Run detection"}</button></form>{scanState && <div className="music-scan-result"><StatusPill status={scanState.status || "pending"} /><p>{scanState.note}</p>{scanState.confidence !== null && scanState.confidence !== undefined && <small>{Math.round(scanState.confidence * 100)}% confidence</small>}{scannedSong && <button className="music-button music-button-small" onClick={() => addSong(scannedSong)}>Add cleared track</button>}</div>}</div></div>
            <div className="music-tracklist"><div className="music-card-head"><div><p className="music-eyebrow">Running order</p><h3>{selected.songs.length} tracks in sequence</h3></div><div className="music-bulk-actions"><label><input type="checkbox" checked={allSongsSelected} onChange={toggleAllSongs} /> All</label>{selectedSongCount > 0 && <><span>{selectedSongCount} selected</span><button type="button" className="music-button music-button-small music-button-ghost" onClick={removeSelectedSongs}>Remove</button><select className="music-move-select" value="" aria-label="Move selected tracks to another playlist" onChange={(event) => { if (event.target.value) void moveSelectedSongsToPlaylist(event.target.value); }}><option value="">Move selected…</option>{playlists.filter((playlist) => playlist.id !== selected.id).map((playlist) => <option value={playlist.id} key={playlist.id}>{playlist.name}</option>)}</select></>}</div></div>{selected.songs.length === 0 ? <div className="music-empty music-empty-small"><span>01</span><p>Your playlist is quiet. Add a direct link or screen a track above.</p></div> : selected.songs.map((song, index) => <div className="music-track" key={song.id} draggable onDragStart={() => setDraggedSongId(song.id)} onDragOver={(event) => event.preventDefault()} onDrop={() => reorderSongs(song.id)}><input type="checkbox" checked={selectedSongIds.includes(song.id)} onChange={() => toggleSongSelection(song.id)} aria-label={`Select ${song.title}`} /><span className="music-drag-grip" aria-hidden="true">⠿</span><span className="music-track-number">{String(index + 1).padStart(2, "0")}</span><div className="music-track-main"><strong>{song.title}</strong><small>{cleanArtist(song.artist)} · {song.url}</small><input className="music-note-input" value={song.notes || ""} placeholder="Add a note…" onChange={(event) => updateSelected({ songs: selected.songs.map((item) => item.id === song.id ? { ...item, notes: event.target.value } : item) })} /></div><StatusPill status={song.copyrightStatus} /><div className="music-track-controls"><select className="music-move-select" value="" aria-label={`Move ${song.title} to another playlist`} onChange={(event) => { if (event.target.value) void moveSongToPlaylist(song.id, event.target.value); }}><option value="">Move…</option>{playlists.filter((playlist) => playlist.id !== selected.id).map((playlist) => <option value={playlist.id} key={playlist.id}>{playlist.name}</option>)}</select><button type="button" onClick={() => moveSong(index, -1)} aria-label="Move track up">↑</button><button type="button" onClick={() => moveSong(index, 1)} aria-label="Move track down">↓</button><button type="button" onClick={() => updateSelected({ songs: selected.songs.filter((item) => item.id !== song.id) })} aria-label="Remove track">×</button></div></div>)}</div>
          </>}
        </section>
      </div>
    </main>
  );
}
