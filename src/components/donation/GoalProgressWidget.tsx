"use client";

import { useState, useEffect } from "react";

interface Props {
  initialRaised: number;
  goal: number;
}

export function GoalProgressWidget({ initialRaised, goal }: Props) {
  const [raised, setRaised] = useState(initialRaised);

  useEffect(() => {
    const poll = async () => {
      try {
        const res = await fetch("/api/donations/total", { cache: "no-store" });
        if (res.ok) {
          const data = await res.json();
          if (typeof data.raised === "number") setRaised(data.raised);
        }
      } catch {
        // Silent fail — keep showing the server-rendered value
      }
    };
    const interval = setInterval(poll, 10000);
    return () => clearInterval(interval);
  }, []);

  const rawPct = (raised / goal) * 100;
  const overfilled = raised >= goal;
  // Bar caps at full; show a minimum visible sliver when anything is raised
  const barPct = raised > 0 ? Math.max(1.5, Math.min(100, rawPct)) : 0;
  const overflow = Math.max(0, raised - goal);

  return (
    <div className="flex min-h-screen w-full items-center justify-center p-8">
      <div className="w-full max-w-2xl">
        <div className="flex items-end justify-between mb-3">
          <div>
            <div className="text-4xl font-bold font-display tabular-nums text-white drop-shadow-2xl">
              ${raised.toLocaleString()}
            </div>
            <div className="text-sm text-white/70 uppercase tracking-wide drop-shadow-lg">
              raised of ${goal.toLocaleString()} goal
            </div>
          </div>
          <div className="text-right">
            <div
              className={[
                "text-2xl font-semibold font-display tabular-nums drop-shadow-2xl",
                overfilled ? "text-success" : "text-accent",
              ].join(" ")}
            >
              {rawPct.toFixed(0)}%
            </div>
            <div className="text-sm text-white/70 tabular-nums drop-shadow-lg">
              {overfilled
                ? `$${overflow.toLocaleString()} over goal`
                : `$${(goal - raised).toLocaleString()} to go`}
            </div>
          </div>
        </div>

        <div className="h-4 w-full overflow-hidden rounded-full bg-white/10 backdrop-blur-sm">
          <div
            className={[
              "h-full rounded-full transition-[width] duration-700 ease-out",
              overfilled
                ? "bg-gradient-to-r from-primary to-success"
                : "bg-gradient-to-r from-primary to-accent",
            ].join(" ")}
            style={{ width: `${barPct}%` }}
          />
        </div>
      </div>
    </div>
  );
}
