"use client";

import { useState } from "react";
import Link from "next/link";
import { Platform, PLATFORM_COLORS, PLATFORM_LABELS } from "@/lib/donation";

export default function SongRecommendationPage() {
  const [platform, setPlatform] = useState<Platform>("twitch");
  const [username, setUsername] = useState("");
  const [song, setSong] = useState("");
  const [link, setLink] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [touched, setTouched] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const usernameValid = username.trim().length >= 2;
  const songValid = song.trim().length >= 1;
  const formValid = usernameValid && songValid;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setTouched(true);
    if (!formValid) return;
    setSubmitting(true);
    setError(null);

    try {
      const res = await fetch("/api/song-recommendation", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          platform,
          username: username.trim(),
          song: song.trim(),
          link: link.trim(),
        }),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({ error: "Request failed" }));
        throw new Error(data.error ?? "Could not send recommendation");
      }

      setSubmitted(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setSubmitting(false);
    }
  };

  const reset = () => {
    setSubmitted(false);
    setUsername("");
    setSong("");
    setLink("");
    setTouched(false);
    setError(null);
  };

  return (
    <main className="relative z-10 flex min-h-screen flex-col">
      <header className="w-full border-b border-border/40">
        <div className="flex items-center justify-between px-6 py-5">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-primary text-sm font-bold text-on-primary font-display">
              y
            </span>
            <span className="font-semibold tracking-tight font-display">stream support</span>
          </Link>
          <div className="flex items-center gap-4">
            <Link href="/stream-start" className="text-xs text-muted uppercase tracking-wider transition-colors hover:text-foreground">Stream Start</Link>
            <Link href="/stream-duration" className="text-xs text-muted uppercase tracking-wider transition-colors hover:text-foreground">Duration</Link>
            <Link href="/" className="text-xs text-muted uppercase tracking-wider transition-colors hover:text-foreground">Support</Link>
          </div>
        </div>
      </header>

      <div className="mx-auto flex w-full max-w-2xl flex-1 flex-col px-5 py-8 sm:py-12">
        <div className="flex flex-1 items-center justify-center py-6">
          {submitted ? (
            <div className="animate-fade-in-up w-full max-w-md text-center">
              <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-success/15 text-success text-xl ring-1 ring-success/30">
                ✓
              </div>
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">
                Recommendation sent!
              </h2>
              <p className="mt-2 text-muted">
                Thanks for the song — I&apos;ll check it out on stream.
              </p>
              <div className="mt-8 flex justify-center gap-3">
                <button
                  type="button"
                  onClick={reset}
                  className="rounded-full px-5 py-4 font-medium text-muted transition-colors hover:text-foreground"
                >
                  Send another
                </button>
                <Link
                  href="/"
                  className="btn-action rounded-full px-6 py-4"
                >
                  Back home
                </Link>
              </div>
            </div>
          ) : (
            <div className="animate-fade-in-up w-full max-w-md">
              <div className="text-center">
                <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-accent/15 text-accent text-xl ring-1 ring-accent/30">
                  ♪
                </div>
                <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">
                  Song Recommendation
                </h2>
                <p className="mt-2 text-muted">
                  Got a song you want me to react to? Drop it here.
                </p>
              </div>

              <form onSubmit={handleSubmit} className="mt-8 space-y-6">
                <div>
                  <label className="text-sm font-medium">Platform</label>
                  <div className="mt-2 grid grid-cols-2 gap-2.5">
                    {(["twitch", "kick"] as Platform[]).map((p) => {
                      const selected = platform === p;
                      const colors = PLATFORM_COLORS[p];
                      return (
                        <button
                          key={p}
                          type="button"
                          onClick={() => setPlatform(p)}
                          style={
                            selected
                              ? { backgroundColor: colors.bg, color: colors.label }
                              : undefined
                          }
                          className={[
                            "rounded-full py-3 font-semibold capitalize transition-all duration-200",
                            selected
                              ? "shadow-lg"
                              : "text-muted hover:text-accent",
                          ].join(" ")}
                        >
                          {PLATFORM_LABELS[p]}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <Field
                  label={`${PLATFORM_LABELS[platform]} username`}
                  value={username}
                  onChange={setUsername}
                  placeholder="yourusername"
                  error={touched && !usernameValid ? "Enter at least 2 characters" : undefined}
                />

                <Field
                  label="Song name"
                  value={song}
                  onChange={setSong}
                  placeholder="Artist - Song Title"
                  error={touched && !songValid ? "Enter the song name" : undefined}
                />

                <Field
                  label="Link"
                  value={link}
                  onChange={setLink}
                  placeholder="https://youtube.com/watch?v=… or Spotify link"
                  inputType="url"
                />

                {error && (
                  <p className="px-4 text-sm text-black">{error}</p>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="btn-action w-full px-6 py-4"
                >
                  {submitting ? "Sending…" : "Send recommendation"}
                </button>
              </form>
            </div>
          )}
        </div>
      </div>

      <footer className="w-full border-t border-border/40 px-5 py-4 text-center text-xs text-muted">
        Made with 💜 for the community
      </footer>
    </main>
  );
}

interface FieldProps {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  error?: string;
  inputType?: string;
}

function Field({ label, value, onChange, placeholder, error, inputType = "text" }: FieldProps) {
  return (
    <div>
      <label className="text-sm font-medium">{label}</label>
      <input
        type={inputType}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className={[
          "mt-2 w-full rounded-full bg-surface/60 px-5 py-3.5 text-foreground outline-none transition-colors placeholder:text-muted/60",
          error ? "ring-1 ring-black/70 focus:bg-surface" : "focus:bg-surface",
        ].join(" ")}
      />
      {error && <p className="mt-1.5 px-4 text-xs text-black">{error}</p>}
    </div>
  );
}
