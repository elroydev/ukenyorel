"use client";

interface Props {
  raised: number;
  goal: number;
}

export function GoalProgress({ raised, goal }: Props) {
  const rawPct = (raised / goal) * 100;
  const overfilled = raised >= goal;
  // Bar caps at full; show a minimum visible sliver when anything is raised
  const barPct = raised > 0 ? Math.max(1.5, Math.min(100, rawPct)) : 0;
  const overflow = Math.max(0, raised - goal);

  return (
    <div className="w-full">
      <div className="flex items-end justify-between">
        <div>
          <div className="text-3xl font-bold font-display tabular-nums">
            ${raised.toLocaleString()}
          </div>
          <div className="text-xs text-muted uppercase tracking-wide">
            raised of ${goal.toLocaleString()} goal
          </div>
        </div>
        <div className="text-right">
          <div
            className={[
              "text-lg font-semibold font-display tabular-nums",
              overfilled ? "text-success" : "text-accent",
            ].join(" ")}
          >
            {rawPct.toFixed(0)}%
          </div>
          <div className="text-xs text-muted tabular-nums">
            {overfilled
              ? `$${overflow.toLocaleString()} over goal`
              : `$${(goal - raised).toLocaleString()} to go`}
          </div>
        </div>
      </div>

      <div className="mt-3 h-3 w-full overflow-hidden rounded-full bg-surface/80">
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
  );
}
