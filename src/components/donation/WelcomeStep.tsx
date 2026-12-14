"use client";

import { GoalProgress } from "./GoalProgress";

interface Props {
  raised: number;
  goal: number;
  onContinue: () => void;
}

export function WelcomeStep({ raised, goal, onContinue }: Props) {
  return (
    <div className="animate-fade-in-up max-w-xl mx-auto">
      <div className="mb-8">
        <GoalProgress raised={raised} goal={goal} />
      </div>
      <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-center">
        This is a sample
      </h1>
      <div className="liquid-glass mt-5 rounded-3xl p-6 space-y-4 text-foreground leading-relaxed text-left">
        <p>
          This is a sample donation flow for a streaming support page. Choose an
          amount, pay with test-mode Stripe, and optionally leave a note along
          with your details.
        </p>
        <p>
          Watching the streams and following on{" "}
          <a
            href="https://example.com"
            target="_blank"
            rel="noopener noreferrer"
            className="font-bold text-primary hover:underline"
          >
            Platform 1
          </a>{" "}
          or{" "}
          <a
            href="https://example.com"
            target="_blank"
            rel="noopener noreferrer"
            className="font-bold text-primary hover:underline"
          >
            Platform 2
          </a>{" "}
          goes a long way also.
        </p>
      </div>
      <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3">
        <button
          onClick={onContinue}
          className="btn-action px-8 py-3.5 text-base"
        >
          Continue to donate
        </button>
        <span className="text-sm text-muted">or</span>
        <a
          href="/song-request"
          className="rounded-full px-8 py-3.5 text-base font-semibold text-foreground border border-primary transition-colors hover:bg-primary hover:text-on-primary"
        >
          Share a track
        </a>
      </div>
    </div>
  );
}
