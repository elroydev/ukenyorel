"use client";

import { DonationDetails, SupporterInfo } from "@/lib/donation";
import { GoalProgress } from "./GoalProgress";

interface Props {
  donation: DonationDetails;
  supporter: SupporterInfo;
  raised: number;
  goal: number;
  onBack: () => void;
  onRestart: () => void;
}

export function ThankYouStep({
  donation,
  supporter,
  raised,
  goal,
  onBack,
  onRestart,
}: Props) {
  return (
    <div className="animate-fade-in-up text-center max-w-xl mx-auto">
      <div className="mx-auto mb-7 flex h-20 w-20 items-center justify-center rounded-full bg-success text-4xl shadow-xl shadow-success/25">
        🎉
      </div>
      <h1 className="text-3xl sm:text-4xl font-bold tracking-tight">
        Thank you, {supporter.username}!
      </h1>
      <p className="mt-4 text-muted leading-relaxed">
        Your{" "}
        <span className="text-foreground font-semibold">
          ${donation.amount.toFixed(2)}
        </span>{" "}
        support means the world. We&apos;ve got your{" "}
        <span className="text-accent">{supporter.platform}</span> and Discord —
        expect a shoutout and a hello soon.
      </p>

      {supporter.note && (
        <blockquote className="mt-6 text-left italic text-foreground/90">
          <span className="text-accent text-2xl leading-none">“</span>
          {supporter.note}
          <span className="text-accent text-2xl leading-none">”</span>
        </blockquote>
      )}

      {/* Live goal progress — donor sees their contribution reflected */}
      <div className="mt-8">
        <div className="mb-2 text-xs text-muted uppercase tracking-wide">
          Your impact on the goal
        </div>
        <GoalProgress raised={raised} goal={goal} />
      </div>

      <dl className="mt-8 space-y-2 text-sm">
        <div className="flex justify-between gap-4">
          <dt className="text-muted">Transaction</dt>
          <dd className="font-mono text-accent">{donation.transactionId}</dd>
        </div>
        <div className="flex justify-between gap-4">
          <dt className="text-muted">Amount</dt>
          <dd className="text-foreground">${donation.amount.toFixed(2)} USD</dd>
        </div>
        <div className="flex justify-between gap-4">
          <dt className="text-muted">When</dt>
          <dd className="text-foreground">
            {new Date(donation.completedAt).toLocaleString()}
          </dd>
        </div>
      </dl>

      <div className="mt-8 flex items-center justify-center gap-3">
        <button
          onClick={onBack}
          className="inline-flex items-center justify-center rounded-full px-6 py-3 font-medium text-muted transition-colors hover:text-foreground"
        >
          Back
        </button>
        <button
          onClick={onRestart}
          className="btn-action px-8 py-3"
        >
          Done
        </button>
      </div>
    </div>
  );
}
