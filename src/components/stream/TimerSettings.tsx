"use client";

export interface TimerConfig {
  hours: number;
  minutes: number;
  seconds: number;
  message?: string;
}

interface Props {
  type: "countdown" | "duration";
  config: TimerConfig;
  onConfigChange: (config: TimerConfig) => void;
  onStart: () => void;
  running: boolean;
}

export function TimerSettings({ type, config, onConfigChange, onStart, running }: Props) {
  const update = (field: keyof TimerConfig, value: number | string) => {
    onConfigChange({ ...config, [field]: value });
  };

  return (
    <div className="liquid-glass rounded-3xl p-6 space-y-5">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold uppercase tracking-wide text-muted">Timer Settings</h3>
      </div>

      {/* Time inputs */}
      <div className="flex items-end gap-3">
        <TimeField label="Hours" value={config.hours} onChange={(v) => update("hours", v)} max={23} />
        <span className="text-2xl text-muted pb-3">:</span>
        <TimeField label="Minutes" value={config.minutes} onChange={(v) => update("minutes", v)} max={59} />
        <span className="text-2xl text-muted pb-3">:</span>
        <TimeField label="Seconds" value={config.seconds} onChange={(v) => update("seconds", v)} max={59} />
      </div>

      {/* Optional message */}
      <div>
        <label className="text-xs text-muted uppercase tracking-wide">
          Message <span className="opacity-60">(optional)</span>
        </label>
        <input
          type="text"
          value={config.message ?? ""}
          onChange={(e) => update("message", e.target.value)}
          placeholder={type === "countdown" ? "Stream starting soon" : "Stream live"}
          maxLength={100}
          className="mt-1.5 w-full rounded-full bg-surface/60 px-4 py-2.5 text-sm text-foreground outline-none transition-colors placeholder:text-muted/60 focus:bg-surface"
        />
      </div>

      {/* Start button */}
      <button
        onClick={onStart}
        disabled={running}
        className="btn-action w-full px-6 py-3 disabled:opacity-50"
      >
        {running ? "Running" : "Start countdown now"}
      </button>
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
        className="mt-1.5 w-full rounded-2xl bg-surface/60 px-3 py-2.5 text-center text-2xl font-bold font-display tabular-nums text-foreground outline-none transition-colors focus:bg-surface"
      />
    </div>
  );
}
