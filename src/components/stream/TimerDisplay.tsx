"use client";

interface Props {
  hours: number;
  minutes: number;
  seconds: number;
  label?: string;
  large?: boolean;
}

export function TimerDisplay({ hours, minutes, seconds, label, large }: Props) {
  const pad = (n: number) => String(n).padStart(2, "0");
  const size = large ? "text-7xl sm:text-8xl" : "text-5xl sm:text-6xl";

  return (
    <div className="text-center">
      {label && (
        <div className="mb-3 text-sm text-muted uppercase tracking-wider">{label}</div>
      )}
      <div className={`font-bold font-display tabular-nums ${size}`}>
        {pad(hours)}
        <span className="text-muted">:</span>
        {pad(minutes)}
        <span className="text-muted">:</span>
        {pad(seconds)}
      </div>
    </div>
  );
}
