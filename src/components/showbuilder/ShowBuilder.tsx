"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import type { ScheduledBlock, ShowBlock, ShowBuilderState } from "@/lib/showbuilder";
import type { Playlist } from "@/lib/music";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { MusicWorkspaceNav } from "@/components/music/MusicWorkspaceNav";

const colors = ["#bb0300", "#23b3b9", "#c99c3d", "#7c3aed", "#15803d"];

function formatTime(minutes: number) {
  const day = Math.floor(minutes / 1440);
  const clock = minutes % 1440;
  const label = `${String(Math.floor(clock / 60)).padStart(2, "0")}:${String(clock % 60).padStart(2, "0")}`;
  return day ? `+${day}d ${label}` : label;
}

function timeToMinute(value: string) {
  const [hours, minutes] = value.split(":").map(Number);
  return (hours || 0) * 60 + (minutes || 0);
}

function minuteToTime(minutes: number) {
  const clock = minutes % 1440;
  return `${String(Math.floor(clock / 60)).padStart(2, "0")}:${String(clock % 60).padStart(2, "0")}`;
}

function playlistDurationMinutes(playlist: Playlist) {
  const totalSeconds = playlist.songs.reduce((total, song) => total + (song.duration && song.duration > 0 ? song.duration : 240), 0);
  return Math.max(1, Math.ceil(totalSeconds / 60));
}

type DragSource = { type: "block"; id: string } | { type: "playlist"; id: string } | { type: "scheduled"; id: string } | null;

export function ShowBuilder() {
  const router = useRouter();
  const [state, setState] = useState<ShowBuilderState>({ blocks: [], schedule: [], startMinute: 0, endMinute: 1440, endDayOffset: 0 });
  const [playlists, setPlaylists] = useState<Playlist[]>([]);
  const [loading, setLoading] = useState(true);
  const [saveState, setSaveState] = useState<"saved" | "saving" | "error">("saved");
  const [confirmClear, setConfirmClear] = useState(false);
  const [draft, setDraft] = useState({ name: "", durationMinutes: 30, color: colors[0] });
  const [dragSource, setDragSource] = useState<DragSource>(null);
  const [selectedScheduleId, setSelectedScheduleId] = useState<string | null>(null);
  const [editingNotes, setEditingNotes] = useState("");
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);
  const [selectedBlockIds, setSelectedBlockIds] = useState<string[]>([]);
  const loaded = useRef(false);

  useEffect(() => {
    Promise.all([
      fetch("/api/showbuilder", { cache: "no-store" }).then((response) => response.json()),
      fetch("/api/playlists", { cache: "no-store" }).then((response) => response.json()),
    ]).then(([showData, playlistData]) => {
      const loadedPlaylists = playlistData.playlists || [];
      const loadedPlaylistDurations = new Map(loadedPlaylists.map((playlist: Playlist) => [playlist.id, playlistDurationMinutes(playlist)]));
      const loadedSchedule = (showData.schedule || []).map((item: ScheduledBlock) => item.playlistId && loadedPlaylistDurations.has(item.playlistId)
        ? { ...item, durationMinutes: loadedPlaylistDurations.get(item.playlistId) || item.durationMinutes }
        : item);
      setState({ blocks: showData.blocks || [], schedule: loadedSchedule, startMinute: showData.startMinute ?? 0, endMinute: showData.endMinute ?? 1440, endDayOffset: showData.endDayOffset ?? 0 });
      setPlaylists(loadedPlaylists);
      loaded.current = true;
    }).finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (!loaded.current) return;
    setSaveState("saving");
    const timer = window.setTimeout(() => {
      fetch("/api/showbuilder", { method: "PUT", headers: { "content-type": "application/json" }, body: JSON.stringify(state) }).then((response) => setSaveState(response.ok ? "saved" : "error")).catch(() => setSaveState("error"));
    }, 600);
    return () => window.clearTimeout(timer);
  }, [state]);

  const sortedSchedule = useMemo(() => [...state.schedule].sort((a, b) => a.startMinute - b.startMinute), [state.schedule]);
  const rangeEnd = state.endMinute + state.endDayOffset * 1440;

  function createBlock(event: React.FormEvent) {
    event.preventDefault();
    if (!draft.name.trim()) return;
    const block: ShowBlock = { id: crypto.randomUUID(), name: draft.name.trim(), durationMinutes: Math.max(1, Math.round(draft.durationMinutes)), color: draft.color, createdAt: new Date().toISOString() };
    setState((current) => ({ ...current, blocks: [...current.blocks, block] }));
    setDraft({ name: "", durationMinutes: 30, color: colors[0] });
  }

  function addToSchedule(blockId?: string, playlistId?: string, targetIndex?: number) {
    setState((current) => {
      const sorted = [...current.schedule].sort((a, b) => a.startMinute - b.startMinute);
      let durationMinutes = 30;

      if (blockId) {
        const block = current.blocks.find((b) => b.id === blockId);
        if (!block) return current;
        durationMinutes = block.durationMinutes;
      } else if (playlistId) {
        const playlist = playlists.find((p) => p.id === playlistId);
        if (!playlist) return current;
        durationMinutes = playlistDurationMinutes(playlist);
      } else {
        return current;
      }

      const newScheduled: ScheduledBlock = {
        id: crypto.randomUUID(),
        blockId,
        playlistId,
        startMinute: current.startMinute,
        durationMinutes,
      };
      const insertionIndex = targetIndex === undefined ? sorted.length : Math.max(0, Math.min(targetIndex, sorted.length));
      const reordered = [...sorted.slice(0, insertionIndex), newScheduled, ...sorted.slice(insertionIndex)];
      let currentTime = current.startMinute;
      const recalculated = reordered.map((item) => {
        const updated = { ...item, startMinute: currentTime };
        currentTime += item.durationMinutes;
        return updated;
      });

      return { ...current, schedule: recalculated };
    });
    setDragSource(null);
  }

  function reorderSchedule(draggedId: string, targetIndex: number) {
    setState((current) => {
      const sorted = [...current.schedule].sort((a, b) => a.startMinute - b.startMinute);
      const draggedItem = sorted.find((item) => item.id === draggedId);
      if (!draggedItem) return current;

      // Remove dragged item from sorted list
      const filtered = sorted.filter((item) => item.id !== draggedId);
      
      // Insert at target index
      const reordered = [...filtered.slice(0, targetIndex), draggedItem, ...filtered.slice(targetIndex)];
      
      // Recalculate start times
      let currentTime = current.startMinute;
      const recalculated = reordered.map((item) => {
        const updated = { ...item, startMinute: currentTime };
        currentTime += item.durationMinutes;
        return updated;
      });

      return { ...current, schedule: recalculated };
    });
    setDragSource(null);
  }

  function removeScheduledBlock(scheduleId: string) {
    setState((current) => ({ ...current, schedule: current.schedule.filter((item) => item.id !== scheduleId) }));
  }

  function updateScheduleNotes(scheduleId: string, notes: string) {
    setState((current) => ({
      ...current,
      schedule: current.schedule.map((item) => (item.id === scheduleId ? { ...item, notes } : item)),
    }));
  }

  function openScheduleModal(scheduleId: string) {
    const scheduled = state.schedule.find((item) => item.id === scheduleId);
    if (scheduled) {
      setSelectedScheduleId(scheduleId);
      setEditingNotes(scheduled.notes || "");
    }
  }

  function closeScheduleModal() {
    setSelectedScheduleId(null);
    setEditingNotes("");
  }

  function saveScheduleNotes() {
    if (selectedScheduleId) {
      updateScheduleNotes(selectedScheduleId, editingNotes);
      closeScheduleModal();
    }
  }

  function clearTimeline() {
    setState((current) => ({ ...current, schedule: [] }));
    setConfirmClear(false);
  }

  function updateBlock(blockId: string, patch: Partial<ShowBlock>) {
    setState((current) => ({ ...current, blocks: current.blocks.map((item) => item.id === blockId ? { ...item, ...patch } : item) }));
  }

  function removeBlock(blockId: string) {
    setState((current) => ({ ...current, blocks: current.blocks.filter((item) => item.id !== blockId), schedule: current.schedule.filter((item) => item.blockId !== blockId) }));
  }

  function toggleBlockSelection(blockId: string) {
    setSelectedBlockIds((current) => current.includes(blockId) ? current.filter((id) => id !== blockId) : [...current, blockId]);
  }

  function toggleAllBlocks() {
    setSelectedBlockIds((current) => current.length === state.blocks.length ? [] : state.blocks.map((block) => block.id));
  }

  function scheduleSelectedBlocks() {
    if (!selectedBlockIds.length) return;
    const selectedIds = new Set(selectedBlockIds);
    setState((current) => {
      const sorted = [...current.schedule].sort((a, b) => a.startMinute - b.startMinute);
      const selectedBlocks = current.blocks.filter((block) => selectedIds.has(block.id));
      const additions = selectedBlocks.map((block) => ({ id: crypto.randomUUID(), blockId: block.id, startMinute: 0, durationMinutes: block.durationMinutes }));
      const combined = [...sorted, ...additions];
      let currentTime = current.startMinute;
      const recalculated = combined.map((item) => {
        const updated = { ...item, startMinute: currentTime };
        currentTime += item.durationMinutes;
        return updated;
      });
      return { ...current, schedule: recalculated };
    });
    setSelectedBlockIds([]);
  }

  function removeSelectedBlocks() {
    if (!selectedBlockIds.length) return;
    const selectedIds = new Set(selectedBlockIds);
    setState((current) => ({ ...current, blocks: current.blocks.filter((block) => !selectedIds.has(block.id)), schedule: current.schedule.filter((item) => !item.blockId || !selectedIds.has(item.blockId)) }));
    setSelectedBlockIds([]);
  }

  function duplicateBlock(block: ShowBlock) {
    const copy: ShowBlock = { ...block, id: crypto.randomUUID(), name: `${block.name} copy`, createdAt: new Date().toISOString() };
    setState((current) => ({ ...current, blocks: [...current.blocks, copy] }));
  }

  if (loading) return <div className="music-loading">Loading showbuilder…</div>;

  return (
    <main className="music-app showbuilder-app">
      {confirmClear && <ConfirmDialog title="Clear the timeline?" message="This removes every scheduled placement but keeps all reusable blocks and playlists." confirmLabel="Clear timeline" onCancel={() => setConfirmClear(false)} onConfirm={clearTimeline} />}
      
      <header className="music-topbar">
        <div>
          <p className="music-eyebrow">Stream Support / music desk</p>
          <h1>Showbuilder</h1>
        </div>
        <MusicWorkspaceNav />
      </header>

      <section className="showbuilder-head">
        <div>
          <p className="music-kicker">PROGRAMMING BOARD</p>
          <h2>Shape the show<br /><em>in 15-minute moves.</em></h2>
        </div>
        <span className={`music-autosave music-autosave-${saveState}`}>{saveState === "saving" || saveState === "error" ? "Saving" : "Saved"}</span>
      </section>

      <div className="showbuilder-layout">
        <aside className="showbuilder-library">
          <form className="show-block-form" onSubmit={createBlock}>
            <input type="text" placeholder="Block name" value={draft.name} onChange={(event) => setDraft((current) => ({ ...current, name: event.target.value }))} required />
            <label>
              Duration <input type="number" min="1" step="1" value={draft.durationMinutes} onChange={(event) => setDraft((current) => ({ ...current, durationMinutes: Math.max(1, Number(event.target.value)) }))} />
            </label>
            <div className="show-color-picker">
              {colors.map((color) => (
                <button key={color} type="button" onClick={() => setDraft((current) => ({ ...current, color }))} style={{ backgroundColor: color }} className={draft.color === color ? "active" : ""} aria-label={`Color ${color}`} />
              ))}
            </div>
            <button type="submit">Create block</button>
          </form>

          <div className="music-section-label show-library-label">
            <span>Reusable blocks</span>
            <strong>{String(state.blocks.length).padStart(2, "0")}</strong>
          </div>
          {state.blocks.length > 0 && <div className="show-bulk-actions"><label><input type="checkbox" checked={selectedBlockIds.length === state.blocks.length} onChange={toggleAllBlocks} /> All</label>{selectedBlockIds.length > 0 && <><span>{selectedBlockIds.length} selected</span><button type="button" onClick={scheduleSelectedBlocks}>Schedule selected</button><button type="button" onClick={removeSelectedBlocks}>Delete selected</button></>}</div>}
          <div className="show-block-list">
            {state.blocks.map((block) => (
              <article className="show-block" key={block.id} draggable onDragStart={() => setDragSource({ type: "block", id: block.id })} onDragEnd={() => setDragSource(null)} style={{ borderLeftColor: block.color }}>
                <input type="checkbox" checked={selectedBlockIds.includes(block.id)} onChange={() => toggleBlockSelection(block.id)} aria-label={`Select ${block.name}`} />
                <span className="music-drag-grip">⠿</span>
                <div>
                  <input className="show-block-name" value={block.name} onChange={(event) => updateBlock(block.id, { name: event.target.value })} />
                  <label className="show-block-duration">
                    Minutes <input type="number" min="1" step="1" value={block.durationMinutes} onChange={(event) => updateBlock(block.id, { durationMinutes: Math.max(1, Number(event.target.value)) })} />
                  </label>
                </div>
                <div className="show-block-actions">
                  <button type="button" onClick={() => duplicateBlock(block)} aria-label={`Duplicate ${block.name}`}>＋</button>
                  <button type="button" onClick={() => removeBlock(block.id)} aria-label={`Delete ${block.name}`}>×</button>
                </div>
              </article>
            ))}
          </div>

          <div className="show-playlist-library">
            <div className="music-section-label">
              <span>Playlist blocks</span>
              <strong>{String(playlists.length).padStart(2, "0")}</strong>
            </div>
            <div className="show-playlist-list">
              {playlists.map((playlist) => (
                <div key={playlist.id} className="show-playlist-block" draggable onDragStart={() => setDragSource({ type: "playlist", id: playlist.id })} onDragEnd={() => setDragSource(null)} style={{ borderLeftColor: "var(--primary)" }}>
                  <span className="music-drag-grip">⠿</span>
                  <Link href={`/player?playlist=${playlist.id}`}>
                    <strong>{playlist.name}</strong>
                    <small>{playlist.songs.length} songs</small>
                  </Link>
                </div>
              ))}
            </div>
          </div>
        </aside>

        <section className="showbuilder-timesheet">
          <div className="show-timesheet-head">
            <div>
              <p className="music-eyebrow">Daily timeline</p>
              <h3>Drag blocks to arrange</h3>
            </div>
            <div className="show-range-controls">
              <div className="show-range-group" aria-label="Timeline time range">
                <label>
                  <span>Start</span>
                  <input type="time" value={minuteToTime(state.startMinute)} onChange={(event) => { const next = timeToMinute(event.target.value); if (next < rangeEnd) setState((current) => { const sorted = [...current.schedule].sort((a, b) => a.startMinute - b.startMinute); let currentTime = next; const recalculated = sorted.map((item) => { const updated = { ...item, startMinute: currentTime }; currentTime += item.durationMinutes; return updated; }); return { ...current, startMinute: next, schedule: recalculated }; }); }} />
                </label>
                <span className="show-range-arrow" aria-hidden="true">→</span>
                <label>
                  <span>End</span>
                  <input type="time" value={minuteToTime(state.endMinute)} onChange={(event) => { const clock = timeToMinute(event.target.value); const next = state.endDayOffset ? clock + 1440 : (clock <= state.startMinute ? clock + 1440 : clock); if (next > state.startMinute) setState((current) => ({ ...current, endMinute: clock, endDayOffset: next >= 1440 ? 1 : 0 })); }} />
                </label>
              </div>
              <label className="show-next-day-toggle">
                <input type="checkbox" checked={state.endDayOffset === 1} onChange={(event) => setState((current) => ({ ...current, endDayOffset: event.target.checked ? 1 : 0, endMinute: event.target.checked ? current.endMinute % 1440 : (current.endMinute % 1440 <= current.startMinute ? 1440 : current.endMinute % 1440) }))} />
                <span>Runs into next day</span>
              </label>
              <div className="show-schedule-actions">
                <button type="button" onClick={() => state.schedule.length > 0 && setConfirmClear(true)} disabled={state.schedule.length === 0} className="show-clear-timeline">Clear timeline</button>
              </div>
            </div>
          </div>

          <div className="show-timeline-list" onDragOver={(event) => { event.preventDefault(); event.dataTransfer.dropEffect = dragSource?.type === "scheduled" ? "move" : "copy"; }} onDrop={(event) => { event.preventDefault(); if (dragSource?.type === "block") addToSchedule(dragSource.id); else if (dragSource?.type === "playlist") addToSchedule(undefined, dragSource.id); }}>
            {sortedSchedule.length === 0 ? (
              <div className="show-timeline-empty">
                <p>No blocks scheduled yet</p>
                <small>Drag blocks from the library to add them to the timeline</small>
              </div>
            ) : (
              sortedSchedule.map((scheduled, index) => {
                const block = scheduled.blockId ? state.blocks.find((item) => item.id === scheduled.blockId) : null;
                const playlistBlock = scheduled.playlistId ? playlists.find((item) => item.id === scheduled.playlistId) : null;
                const endMinute = scheduled.startMinute + scheduled.durationMinutes;

                return (
                  <div key={scheduled.id}>
                    {dragOverIndex === index && dragSource && (
                      <div className="show-timeline-drop-indicator" />
                    )}
                    <div
                      className="show-timeline-row"
                      draggable
                      onDragStart={() => setDragSource({ type: "scheduled", id: scheduled.id })}
                      onDragEnd={() => { setDragSource(null); setDragOverIndex(null); }}
                      onDragOver={(event) => { event.preventDefault(); event.dataTransfer.dropEffect = dragSource?.type === "scheduled" ? "move" : "copy"; if (dragSource) setDragOverIndex(index); }}
                      onDragLeave={() => setDragOverIndex(null)}
                      onDrop={(event) => { event.preventDefault(); event.stopPropagation(); if (dragSource?.type === "scheduled") reorderSchedule(dragSource.id, index); else if (dragSource?.type === "block") addToSchedule(dragSource.id, undefined, index); else if (dragSource?.type === "playlist") addToSchedule(undefined, dragSource.id, index); setDragOverIndex(null); }}
                      onClick={() => playlistBlock ? router.push(`/player?playlist=${playlistBlock.id}`) : openScheduleModal(scheduled.id)}
                      style={{ borderLeftColor: block?.color || "var(--primary)", cursor: "pointer" }}
                    >
                      <div className="show-timeline-row-time">
                        <strong>{formatTime(scheduled.startMinute)}</strong>
                        <small>→ {formatTime(endMinute)}</small>
                      </div>
                      <div className="show-timeline-row-content">
                        <strong>{block?.name || playlistBlock?.name}</strong>
                          {playlistBlock && <small>{playlistBlock.songs.length} songs</small>}
                        {scheduled.notes && <p className="show-timeline-row-notes">{scheduled.notes}</p>}
                      </div>
                      <div className="show-timeline-row-duration">
                        <span>{scheduled.durationMinutes}m</span>
                      </div>
                      <button type="button" className="show-timeline-row-remove" onClick={(e) => { e.stopPropagation(); removeScheduledBlock(scheduled.id); }} title="Remove from timeline">×</button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </section>
      </div>

      {selectedScheduleId && (
      <div className="show-schedule-modal-overlay" onClick={closeScheduleModal}>
        <div className="show-schedule-modal" onClick={(e) => e.stopPropagation()}>
          {(() => {
            const scheduled = state.schedule.find((item) => item.id === selectedScheduleId);
            const block = scheduled?.blockId ? state.blocks.find((item) => item.id === scheduled.blockId) : null;
            const playlistBlock = scheduled?.playlistId ? playlists.find((item) => item.id === scheduled.playlistId) : null;
            const endMinute = scheduled ? scheduled.startMinute + scheduled.durationMinutes : 0;

            return (
              <>
                <div className="show-schedule-modal-head">
                  <h2>{block?.name || playlistBlock?.name}</h2>
                  <button type="button" className="show-schedule-modal-close" onClick={closeScheduleModal}>×</button>
                </div>
                <div className="show-schedule-modal-body">
                  <div className="show-schedule-modal-info">
                    <div>
                      <strong>Time</strong>
                      <p>{formatTime(scheduled?.startMinute || 0)} → {formatTime(endMinute)}</p>
                    </div>
                    <div>
                      <strong>Duration</strong>
                      <p>{scheduled?.durationMinutes}m</p>
                    </div>
                  </div>
                  <div className="show-schedule-modal-notes">
                    <label>
                      <strong>Notes for this slot</strong>
                      <textarea value={editingNotes} onChange={(e) => setEditingNotes(e.target.value)} placeholder="Add notes specific to this time slot..." />
                    </label>
                  </div>
                </div>
                <div className="show-schedule-modal-footer">
                  <button type="button" className="show-schedule-modal-save" onClick={saveScheduleNotes}>Save notes</button>
                  <button type="button" className="show-schedule-modal-cancel" onClick={closeScheduleModal}>Close</button>
                </div>
              </>
            );
          })()}
        </div>
      </div>
      )}
    </main>
  );
}
