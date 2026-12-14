import { DonationStep } from "@/lib/donation";

const STEPS: { id: DonationStep; label: string }[] = [
  { id: "welcome", label: "Start" },
  { id: "donate", label: "Donate" },
  { id: "form", label: "Your Info" },
  { id: "thank-you", label: "Done" },
];

export function StepProgress({ current }: { current: DonationStep }) {
  const currentIndex = STEPS.findIndex((s) => s.id === current);

  return (
    <nav aria-label="Progress" className="w-full">
      <ol className="flex items-center gap-1.5">
        {STEPS.map((step, i) => {
          const done = i < currentIndex;
          const active = i === currentIndex;
          return (
            <li key={step.id} className="flex items-center gap-1.5 flex-1 last:flex-none">
              <div className="flex items-center gap-2">
                <span
                  className={[
                    "flex h-7 w-7 items-center justify-center rounded-full text-xs font-semibold transition-all duration-300",
                    done
                      ? "bg-success text-black"
                      : active
                        ? "bg-primary text-on-primary ring-2 ring-primary/30"
                        : "text-muted",
                  ].join(" ")}
                >
                  {done ? "✓" : i + 1}
                </span>
                <span
                  className={[
                    "text-xs hidden sm:inline transition-colors",
                    active ? "text-foreground font-medium" : "text-muted",
                  ].join(" ")}
                >
                  {step.label}
                </span>
              </div>
              {i < STEPS.length - 1 && (
                <span
                  className={[
                    "h-px flex-1 mx-1 transition-colors duration-500",
                    done ? "bg-success/50" : "bg-border",
                  ].join(" ")}
                />
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
