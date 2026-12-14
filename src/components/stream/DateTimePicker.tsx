"use client";

import { useState, useEffect, useRef } from "react";

interface Props {
  value?: string; // ISO datetime string
  onChange: (iso: string) => void;
  label?: string;
}

const MONTHS = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];

function parseValue(value?: string) {
  if (!value) return null;
  const d = new Date(value);
  if (isNaN(d.getTime())) return null;
  return {
    year: d.getFullYear(),
    month: d.getMonth(),
    day: d.getDate(),
    hour: d.getHours(),
    minute: d.getMinutes(),
  };
}

function toISO(year: number, month: number, day: number, hour: number, minute: number) {
  return new Date(year, month, day, hour, minute).toISOString();
}

export function DateTimePicker({ value, onChange, label }: Props) {
  const parsed = parseValue(value);
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  const [month, setMonth] = useState(parsed?.month ?? new Date().getMonth());
  const [day, setDay] = useState(parsed?.day ?? new Date().getDate());
  const [year, setYear] = useState(parsed?.year ?? new Date().getFullYear());
  const [hour, setHour] = useState(parsed?.hour ?? 20);
  const [minute, setMinute] = useState(parsed?.minute ?? 0);

  const [syncedValue, setSyncedValue] = useState(value);
  if (value !== syncedValue) {
    setSyncedValue(value);
    if (parsed) {
      setMonth(parsed.month);
      setDay(parsed.day);
      setYear(parsed.year);
      setHour(parsed.hour);
      setMinute(parsed.minute);
    }
  }

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const displayHour = hour === 0 ? 12 : hour > 12 ? hour - 12 : hour;
  const isPM = hour >= 12;

  const commit = (m = month, d = day, y = year, h = hour, min = minute) => {
    onChange(toISO(y, m, d, h, min));
  };

  const toggleAMPM = () => {
    const newHour = isPM ? hour - 12 : hour + 12;
    setHour(newHour);
    commit(month, day, year, newHour, minute);
  };

  const displayDate = value
    ? `${MONTHS[month]} ${day}, ${year}`
    : "Select date & time";
  const displayTime = `${displayHour}:${String(minute).padStart(2, "0")} ${isPM ? "PM" : "AM"}`;

  return (
    <div ref={ref} className="relative">
      {label && (
        <label className="text-xs text-muted uppercase tracking-wide">{label}</label>
      )}
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className={`mt-1.5 w-full rounded-full bg-surface/60 px-4 py-2.5 text-sm text-left outline-none transition-colors hover:bg-surface ${!value ? "text-muted" : "text-foreground"}`}
      >
        {value ? (
          <span className="flex items-center justify-between">
            <span>{displayDate}</span>
            <span className="text-accent font-display tabular-nums">{displayTime}</span>
          </span>
        ) : (
          displayDate
        )}
      </button>

      {open && (
        <div className="absolute z-50 mt-2 w-full rounded-2xl border border-border/60 bg-surface-2 p-4 shadow-xl shadow-black/40 space-y-4">
          {/* Date row */}
          <div>
            <div className="text-xs text-muted uppercase tracking-wide mb-2">Date</div>
            <div className="flex gap-2">
              <PillSelect
                options={MONTHS.map((m, i) => ({ label: m, value: i }))}
                value={month}
                onChange={(v) => { setMonth(v); commit(v, day, year, hour, minute); }}
              />
              <PillSelect
                options={Array.from({ length: daysInMonth }, (_, i) => ({ label: String(i + 1), value: i + 1 }))}
                value={day}
                onChange={(v) => { setDay(v); commit(month, v, year, hour, minute); }}
              />
              <PillSelect
                options={[{ label: String(year), value: year }, { label: String(year + 1), value: year + 1 }]}
                value={year}
                onChange={(v) => { setYear(v); commit(month, day, v, hour, minute); }}
              />
            </div>
          </div>

          {/* Time row */}
          <div>
            <div className="text-xs text-muted uppercase tracking-wide mb-2">Time</div>
            <div className="flex items-center gap-2">
              <PillSelect
                options={Array.from({ length: 12 }, (_, i) => ({ label: String(i + 1), value: i + 1 }))}
                value={displayHour}
                onChange={(v) => {
                  const newHour = isPM ? v + 12 : v === 12 ? 0 : v;
                  setHour(newHour);
                  commit(month, day, year, newHour, minute);
                }}
              />
              <span className="text-muted text-sm">:</span>
              <PillSelect
                options={Array.from({ length: 60 }, (_, i) => ({ label: String(i).padStart(2, "0"), value: i }))}
                value={minute}
                onChange={(v) => { setMinute(v); commit(month, day, year, hour, v); }}
              />
              <button
                type="button"
                onClick={toggleAMPM}
                className="rounded-full bg-primary/20 px-3 py-1.5 text-xs font-bold text-primary transition-colors hover:bg-primary/30"
              >
                {isPM ? "PM" : "AM"}
              </button>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-border/40">
            {value && (
              <button
                type="button"
                onClick={() => { onChange(""); setOpen(false); }}
                className="rounded-full px-3 py-1.5 text-xs text-muted transition-colors hover:text-foreground"
              >
                Clear
              </button>
            )}
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="rounded-full bg-accent/20 px-4 py-1.5 text-xs font-medium text-accent transition-colors hover:bg-accent/30"
            >
              Done
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function PillSelect({
  options,
  value,
  onChange,
}: {
  options: { label: string; value: number }[];
  value: number;
  onChange: (v: number) => void;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const selected = options.find((o) => o.value === value);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  return (
    <div ref={ref} className="relative flex-1">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="w-full rounded-full bg-surface px-3 py-2 text-center text-sm font-display tabular-nums text-foreground outline-none transition-colors hover:bg-background"
      >
        {selected?.label ?? "—"}
      </button>
      {open && (
        <div className="absolute z-50 mt-1 max-h-40 w-full overflow-y-auto rounded-xl border border-border/60 bg-surface-2 py-1 shadow-lg shadow-black/40">
          {options.map((o) => (
            <button
              key={o.value}
              type="button"
              onClick={() => { onChange(o.value); setOpen(false); }}
              className={`block w-full px-3 py-1.5 text-center text-sm transition-colors hover:bg-surface ${o.value === value ? "text-accent font-bold" : "text-foreground"}`}
            >
              {o.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
