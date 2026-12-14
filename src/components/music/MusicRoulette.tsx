"use client";

import { FormEvent, useMemo, useRef, useState } from "react";
import { MusicWorkspaceNav } from "@/components/music/MusicWorkspaceNav";

const wheelColors = ["#bb0300", "#23b3b9", "#c99c3d", "#7c3aed", "#15803d", "#d65a22"];

export function MusicRoulette() {
  const [tags, setTags] = useState<string[]>([]);
  const [tagDraft, setTagDraft] = useState("");
  const [selectedTag, setSelectedTag] = useState("");
  const [rotation, setRotation] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const spinTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const wheelBackground = useMemo(() => {
    if (!tags.length) return "conic-gradient(from -90deg, var(--surface-2), var(--surface-2))";
    const slice = 100 / tags.length;
    return `conic-gradient(from 0deg, ${tags.map((_, index) => `${wheelColors[index % wheelColors.length]} ${index * slice}% ${(index + 1) * slice}%`).join(", ")})`;
  }, [tags]);

  function addTag(event: FormEvent) {
    event.preventDefault();
    const tag = tagDraft.trim();
    if (!tag || tags.some((item) => item.toLowerCase() === tag.toLowerCase())) return;
    setTags((current) => [...current, tag]);
    setTagDraft("");
    setSelectedTag("");
  }

  function removeTag(tag: string) {
    setTags((current) => current.filter((item) => item !== tag));
    if (selectedTag === tag) setSelectedTag("");
  }

  function spin() {
    if (spinning || !tags.length) return;
    const winnerIndex = Math.floor(Math.random() * tags.length);
    const slice = 360 / tags.length;
    const winnerCenterAngle = winnerIndex * slice + slice / 2;
    const nextRotation = Math.ceil((rotation + 1) / 360) * 360 + 1440 - winnerCenterAngle;
    setSpinning(true);
    setSelectedTag("");
    setRotation(nextRotation);
    spinTimer.current = setTimeout(() => {
      setSelectedTag(tags[winnerIndex]);
      setSpinning(false);
    }, 3600);
  }

  return (
    <main className="music-app music-roulette-app">
      <header className="music-topbar">
        <div><p className="music-eyebrow">Stream Support / music desk</p><h1>Roulette</h1></div>
        <MusicWorkspaceNav />
      </header>

      <section className="roulette-intro">
        <div>
          <p className="music-kicker">LIVE PROGRAMMING TOOL</p>
          <h2>Stream<br /><em>roulette.</em></h2>
        </div>
      </section>

      <section className="roulette-workspace">
        <div className="roulette-wheel-panel">
          <div className="roulette-wheel-wrap">
            <div className="roulette-wheel" style={{ background: wheelBackground, transform: `rotate(${rotation}deg)` }}>
              {tags.length > 0 ? tags.map((tag, index) => {
                const angle = (360 / tags.length) * (index + 0.5);
                return <span key={tag} className="roulette-wheel-label" style={{ transform: `rotate(${angle}deg) translateX(8%) rotate(90deg)` }}>{tag}</span>;
              }) : <span className="roulette-empty-label">Add tags to begin</span>}
              <div className="roulette-wheel-hub">YK</div>
            </div>
          </div>
          <div className="roulette-result" aria-live="polite">
            <span className="music-eyebrow">{spinning ? "Selecting" : selectedTag ? "Selected tag" : "Ready when you are"}</span>
            <strong>{spinning ? "…" : selectedTag || "—"}</strong>
          </div>
          <button type="button" className="music-button roulette-spin-button" onClick={spin} disabled={!tags.length || spinning}>{spinning ? "Spinning…" : "Spin the wheel"}</button>
        </div>

        <aside className="roulette-tags-panel">
          <div className="music-card-head"><div><p className="music-eyebrow">Temporary set</p><h3>Wheel tags</h3></div><span>{tags.length} added</span></div>
          <form className="roulette-tag-form" onSubmit={addTag}>
            <input value={tagDraft} onChange={(event) => setTagDraft(event.target.value)} placeholder="e.g. throwbacks" aria-label="Add a roulette tag" />
            <button type="submit" className="music-button music-button-small">Add tag</button>
          </form>
          <div className="roulette-tag-list">
            {tags.length === 0 ? <div className="roulette-tag-empty">Your live tags will appear here. Add a few moods, eras, or show ideas.</div> : tags.map((tag, index) => <div className="roulette-tag" key={tag}><span className="roulette-tag-swatch" style={{ background: wheelColors[index % wheelColors.length] }} /><span>{tag}</span><button type="button" onClick={() => removeTag(tag)} aria-label={`Remove ${tag}`}>×</button></div>)}
          </div>
          {tags.length > 0 && <button type="button" className="music-button music-button-ghost roulette-clear-button" onClick={() => { setTags([]); setSelectedTag(""); setRotation(0); }}>Clear live set</button>}
          <p className="roulette-note">Tags exist only in this session. Refreshing or leaving the page clears the wheel.</p>
        </aside>
      </section>

      {selectedTag && !spinning && (
        <div className="roulette-result-overlay" role="presentation" onClick={() => setSelectedTag("")}>
          <div className="roulette-result-modal" role="dialog" aria-modal="true" aria-labelledby="roulette-result-title" onClick={(event) => event.stopPropagation()}>
            <span className="music-eyebrow">The wheel chose</span>
            <h2 id="roulette-result-title">{selectedTag}</h2>
            <p>That is the next move. Take it and keep the room moving.</p>
            <button type="button" className="music-button" onClick={() => setSelectedTag("")}>Keep going</button>
          </div>
        </div>
      )}
    </main>
  );
}
