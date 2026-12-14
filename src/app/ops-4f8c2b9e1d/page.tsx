"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { DateTimePicker } from "@/components/stream/DateTimePicker";

interface BroadcastConfig {
  hours: number;
  minutes: number;
  seconds: number;
  message: string;
  autoStart: boolean;
  startTime?: string; // datetime-local value
  endTime?: string;   // datetime-local value (duration only)
}

interface SavedSetting {
  name: string;
  type: "countdown" | "duration";
  hours: number;
  minutes: number;
  seconds: number;
  message?: string;
}

const DEFAULT_COUNTDOWN: BroadcastConfig = {
  hours: 0,
  minutes: 5,
  seconds: 0,
  message: "Stream starting soon",
  autoStart: true,
};

const DEFAULT_DURATION: BroadcastConfig = {
  hours: 2,
  minutes: 0,
  seconds: 0,
  message: "Stream live",
  autoStart: true,
};

export default function MissionControlPage() {
  const [countdown, setCountdown] = useState<BroadcastConfig>(DEFAULT_COUNTDOWN);
  const [duration, setDuration] = useState<BroadcastConfig>(DEFAULT_DURATION);
  const [sending, setSending] = useState<"countdown" | "duration" | "stop-countdown" | "stop-duration" | null>(null);
  const [status, setStatus] = useState<string | null>(null);

  // Load last used configs from Redis on mount
  useEffect(() => {
    const loadConfigs = async () => {
      try {
        const [cdRes, durRes] = await Promise.all([
          fetch("/api/mc-config?type=countdown", { cache: "no-store" }),
          fetch("/api/mc-config?type=duration", { cache: "no-store" }),
        ]);
        const cdData = await cdRes.json();
        const durData = await durRes.json();
        if (cdData.config) {
          setCountdown({
            hours: cdData.config.hours,
            minutes: cdData.config.minutes,
            seconds: cdData.config.seconds,
            message: cdData.config.message,
            autoStart: cdData.config.autoStart,
            startTime: cdData.config.startTime,
            endTime: cdData.config.endTime,
          });
        }
        if (durData.config) {
          setDuration({
            hours: durData.config.hours,
            minutes: durData.config.minutes,
            seconds: durData.config.seconds,
            message: durData.config.message,
            autoStart: durData.config.autoStart,
            startTime: durData.config.startTime,
            endTime: durData.config.endTime,
          });
        }
      } catch {
        // Silent fail — defaults are fine
      }
    };
    loadConfigs();
  }, []);

  const broadcast = async (type: "countdown" | "duration", config: BroadcastConfig) => {
    setSending(type);
    setStatus(null);

    // Calculate h/m/s from start/end times if set
    let hours = config.hours;
    let minutes = config.minutes;
    let seconds = config.seconds;

    if (type === "countdown" && config.startTime) {
      const target = new Date(config.startTime).getTime();
      const diff = Math.max(0, Math.floor((target - Date.now()) / 1000));
      hours = Math.floor(diff / 3600);
      minutes = Math.floor((diff % 3600) / 60);
      seconds = diff % 60;
    } else if (type === "duration" && config.endTime) {
      const end = new Date(config.endTime).getTime();
      const diff = Math.max(0, Math.floor((end - Date.now()) / 1000));
      hours = Math.floor(diff / 3600);
      minutes = Math.floor((diff % 3600) / 60);
      seconds = diff % 60;
    }

    try {
      const res = await fetch("/api/timer-broadcast", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type,
          hours,
          minutes,
          seconds,
          message: config.message || undefined,
          auto_start: config.autoStart,
        }),
      });
      if (!res.ok) {
        const { error } = await res.json().catch(() => ({ error: "Broadcast failed" }));
        setStatus(`${type} broadcast failed: ${error}`);
      } else {
        setStatus(`${type === "countdown" ? "Stream start" : "Duration"} broadcast sent to all instances`);
        // Save config to Redis so it reloads on next visit
        await fetch("/api/mc-config", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            type,
            hours: config.hours,
            minutes: config.minutes,
            seconds: config.seconds,
            message: config.message,
            autoStart: config.autoStart,
            startTime: config.startTime,
            endTime: config.endTime,
          }),
        }).catch(() => {});
      }
    } catch {
      setStatus("Broadcast failed");
    } finally {
      setSending(null);
      setTimeout(() => setStatus(null), 4000);
    }
  };

  const stopType = async (type: "countdown" | "duration") => {
    setSending(`stop-${type}`);
    setStatus(null);
    try {
      const res = await fetch(`/api/timer-broadcast?type=${type}`, { method: "DELETE" });
      if (!res.ok) {
        setStatus(`Stop ${type} failed`);
      } else {
        setStatus(`Stop sent to all ${type === "countdown" ? "stream start" : "duration"} instances`);
      }
    } catch {
      setStatus("Stop failed");
    } finally {
      setSending(null);
      setTimeout(() => setStatus(null), 4000);
    }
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
          <span className="text-xs text-muted uppercase tracking-wider">Mission Control</span>
        </div>
      </header>

      <div className="mx-auto flex w-full max-w-4xl flex-1 flex-col px-5 py-12">
        <div className="mb-10 text-center">
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight">Mission Control</h1>
          <p className="mt-2 text-muted">
            Push timer settings to every open instance of the stream pages. Overrides any manual inputs.
          </p>
        </div>

        <div className="grid gap-6 sm:grid-cols-2">
          {/* Stream Start (Countdown) */}
          <BroadcastCard
            type="countdown"
            title="Stream Start"
            subtitle="Countdown to going live"
            config={countdown}
            onChange={setCountdown}
            onBroadcast={() => broadcast("countdown", countdown)}
            sending={sending === "countdown"}
          />

          {/* Stream Duration */}
          <BroadcastCard
            type="duration"
            title="Stream Duration"
            subtitle="How long the stream runs"
            config={duration}
            onChange={setDuration}
            onBroadcast={() => broadcast("duration", duration)}
            sending={sending === "duration"}
          />
        </div>

        <div className="mt-8 flex justify-center gap-4">
          <button
            onClick={() => stopType("countdown")}
            disabled={sending === "stop-countdown"}
            className="rounded-full border border-black/40 px-6 py-3 text-sm font-medium text-black transition-colors hover:bg-black/10 disabled:opacity-50"
          >
            {sending === "stop-countdown" ? "Stopping..." : "Stop all start instances"}
          </button>
          <button
            onClick={() => stopType("duration")}
            disabled={sending === "stop-duration"}
            className="rounded-full border border-black/40 px-6 py-3 text-sm font-medium text-black transition-colors hover:bg-black/10 disabled:opacity-50"
          >
            {sending === "stop-duration" ? "Stopping..." : "Stop all duration instances"}
          </button>
        </div>

        {status && (
          <div className="mt-6 text-center">
            <span className={`text-sm ${status.includes("failed") ? "text-black" : "text-success"}`}>
              {status}
            </span>
          </div>
        )}
      </div>
    </main>
  );
}

function BroadcastCard({
  type,
  title,
  subtitle,
  config,
  onChange,
  onBroadcast,
  sending,
}: {
  type: "countdown" | "duration";
  title: string;
  subtitle: string;
  config: BroadcastConfig;
  onChange: (config: BroadcastConfig) => void;
  onBroadcast: () => void;
  sending: boolean;
}) {
  const [savedSettings, setSavedSettings] = useState<SavedSetting[]>([]);
  const [settingName, setSettingName] = useState("");
  const [saving, setSaving] = useState(false);
  const [saveStatus, setSaveStatus] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [recallValue, setRecallValue] = useState("");
  const [livePreview, setLivePreview] = useState<string>("");

  // Live countdown/duration preview from set times
  useEffect(() => {
    if (type === "countdown" && config.startTime) {
      const update = () => {
        const target = new Date(config.startTime!).getTime();
        const diff = Math.max(0, Math.floor((target - Date.now()) / 1000));
        const h = Math.floor(diff / 3600);
        const m = Math.floor((diff % 3600) / 60);
        const s = diff % 60;
        setLivePreview(`${h}h ${m}m ${s}s`);
      };
      update();
      const interval = setInterval(update, 1000);
      return () => clearInterval(interval);
    } else if (type === "duration" && config.endTime) {
      const update = () => {
        const end = new Date(config.endTime!).getTime();
        const diff = Math.max(0, Math.floor((end - Date.now()) / 1000));
        const h = Math.floor(diff / 3600);
        const m = Math.floor((diff % 3600) / 60);
        const s = diff % 60;
        setLivePreview(`${h}h ${m}m ${s}s`);
      };
      update();
      const interval = setInterval(update, 1000);
      return () => clearInterval(interval);
    }
  }, [type, config.startTime, config.endTime]);

  const shownPreview = (type === "countdown" && config.startTime) || (type === "duration" && config.endTime) ? livePreview : "";

  const fetchSettings = useCallback(async () => {
    try {
      const res = await fetch(`/api/timer-settings?type=${type}`, { cache: "no-store" });
      const data = await res.json();
      setSavedSettings(data.settings ?? []);
    } catch {
      setSavedSettings([]);
    } finally {
      setLoading(false);
    }
  }, [type]);

  useEffect(() => {
    let active = true;
    fetch(`/api/timer-settings?type=${type}`, { cache: "no-store" })
      .then((res) => res.json())
      .then((data) => active && setSavedSettings(data.settings ?? []))
      .catch(() => active && setSavedSettings([]))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [type]);

  const update = (field: keyof BroadcastConfig, value: number | string | boolean) => {
    onChange({ ...config, [field]: value });
  };

  const handleSave = async () => {
    if (!settingName.trim()) {
      setSaveStatus("Enter a name first");
      return;
    }
    setSaving(true);
    setSaveStatus(null);
    try {
      const res = await fetch("/api/timer-settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: settingName.trim(),
          type,
          hours: config.hours,
          minutes: config.minutes,
          seconds: config.seconds,
          message: config.message || undefined,
        }),
      });
      if (!res.ok) {
        const { error } = await res.json().catch(() => ({ error: "Save failed" }));
        setSaveStatus(error ?? "Save failed");
      } else {
        setSaveStatus("Saved!");
        setSettingName("");
        await fetchSettings();
      }
    } catch {
      setSaveStatus("Save failed");
    } finally {
      setSaving(false);
      setTimeout(() => setSaveStatus(null), 3000);
    }
  };

  const handleRecall = (name: string) => {
    if (!name) return;
    const setting = savedSettings.find((s) => s.name === name);
    if (!setting) return;
    onChange({
      ...config,
      hours: setting.hours,
      minutes: setting.minutes,
      seconds: setting.seconds,
      message: setting.message ?? config.message,
    });
    setSaveStatus(`Recalled "${name}"`);
    setRecallValue("");
    setTimeout(() => setSaveStatus(null), 3000);
  };

  return (
    <div className="liquid-glass rounded-3xl p-6 space-y-5">
      <div>
        <h2 className="text-lg font-bold">{title}</h2>
        <p className="text-xs text-muted">{subtitle}</p>
      </div>

      {/* Time-based inputs */}
      {type === "countdown" && (
        <div>
          <DateTimePicker
            label="Go-live time"
            value={config.startTime}
            onChange={(iso) => update("startTime", iso)}
          />
          {shownPreview && (
            <p className="mt-2 text-sm text-success font-display tabular-nums">
              Countdown: {shownPreview}
            </p>
          )}
        </div>
      )}

      {type === "duration" && (
        <div className="space-y-3">
          <DateTimePicker
            label="Stream end time"
            value={config.endTime}
            onChange={(iso) => update("endTime", iso)}
          />
          {shownPreview && (
            <p className="text-sm text-success font-display tabular-nums">
              Duration: {shownPreview}
            </p>
          )}
        </div>
      )}

      {/* Manual h/m/s (fallback / fine-tune) */}
      <div className="border-t border-border/40 pt-4">
        <label className="text-xs text-muted uppercase tracking-wide mb-2 block">Or set manually</label>
        <div className="flex items-end gap-3">
          <TimeField label="Hrs" value={config.hours} onChange={(v) => update("hours", v)} max={23} />
          <span className="text-xl text-muted pb-3">:</span>
          <TimeField label="Min" value={config.minutes} onChange={(v) => update("minutes", v)} max={59} />
          <span className="text-xl text-muted pb-3">:</span>
          <TimeField label="Sec" value={config.seconds} onChange={(v) => update("seconds", v)} max={59} />
        </div>
      </div>

      <div>
        <label className="text-xs text-muted uppercase tracking-wide">Message</label>
        <input
          type="text"
          value={config.message}
          onChange={(e) => update("message", e.target.value)}
          maxLength={100}
          className="mt-1.5 w-full rounded-full bg-surface/60 px-4 py-2.5 text-sm text-foreground outline-none transition-colors placeholder:text-muted/60 focus:bg-surface"
        />
      </div>

      <label className="flex items-center gap-2.5 cursor-pointer">
        <input
          type="checkbox"
          checked={config.autoStart}
          onChange={(e) => update("autoStart", e.target.checked)}
          className="h-4 w-4 rounded accent-[#0d0905]"
        />
        <span className="text-sm text-muted">Auto-start on receive</span>
      </label>

      <button
        onClick={onBroadcast}
        disabled={sending}
        className="btn-action w-full px-6 py-3 disabled:opacity-50"
      >
        {sending ? "Sending..." : "Broadcast to all instances"}
      </button>

      {/* Save / Recall */}
      <div className="border-t border-border/40 pt-4 space-y-3">
        <div>
          <label className="text-xs text-muted uppercase tracking-wide">Recall saved setting</label>
          <select
            value={recallValue}
            onChange={(e) => handleRecall(e.target.value)}
            disabled={loading || savedSettings.length === 0}
            className="mt-1.5 w-full rounded-full bg-surface/60 px-4 py-2.5 text-sm text-foreground outline-none transition-colors focus:bg-surface disabled:opacity-50"
          >
            <option value="" disabled>
              {loading ? "Loading..." : savedSettings.length === 0 ? "No saved settings yet" : "Select a setting..."}
            </option>
            {savedSettings.map((s) => (
              <option key={s.name} value={s.name}>
                {s.name} ({s.hours}h {s.minutes}m {s.seconds}s)
              </option>
            ))}
          </select>
        </div>

        <div className="flex gap-2">
          <input
            type="text"
            value={settingName}
            onChange={(e) => setSettingName(e.target.value)}
            placeholder="Name this setting"
            maxLength={50}
            className="flex-1 rounded-full bg-surface/60 px-4 py-2.5 text-sm text-foreground outline-none transition-colors placeholder:text-muted/60 focus:bg-surface"
          />
          <button
            onClick={handleSave}
            disabled={saving || !settingName.trim()}
            className="rounded-full px-5 py-2.5 text-sm font-medium text-accent transition-colors hover:text-accent/80 disabled:opacity-50"
          >
            {saving ? "Saving..." : "Save"}
          </button>
        </div>
        {saveStatus && (
          <p className={`text-xs ${saveStatus === "Saved!" ? "text-success" : "text-black"}`}>
            {saveStatus}
          </p>
        )}
      </div>
    </div>
  );
}

function TimeField({
  label,
  value,
  onChange,
  max,
}: {
  label: string;
  value: number;
  onChange: (v: number) => void;
  max: number;
}) {
  return (
    <div className="flex-1">
      <label className="text-xs text-muted uppercase tracking-wide">{label}</label>
      <input
        type="number"
        min={0}
        max={max}
        value={value}
        onChange={(e) => {
          const v = parseInt(e.target.value, 10);
          onChange(isNaN(v) ? 0 : Math.max(0, Math.min(max, v)));
        }}
        className="mt-1.5 w-full rounded-2xl bg-surface/60 px-3 py-2.5 text-center text-xl font-bold font-display tabular-nums text-foreground outline-none transition-colors focus:bg-surface"
      />
    </div>
  );
}
