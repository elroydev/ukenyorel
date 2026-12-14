"use client";

import { useState } from "react";
import { DonationDetails } from "@/lib/donation";
import { PaymentForm } from "./PaymentForm";

interface Props {
  onComplete: (details: DonationDetails) => void;
  onBack: () => void;
}

const MIN = 1;
const MAX = 10000;

export function DonateStep({ onComplete, onBack }: Props) {
  const [amount, setAmount] = useState<number>(1);
  const [phase, setPhase] = useState<"select" | "pay">("select");

  const pct = ((amount - MIN) / (MAX - MIN)) * 100;

  // Phase 2: Stripe Payment Element is mounted
  if (phase === "pay") {
    return (
      <div className="animate-fade-in-up max-w-xl mx-auto">
        <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-center">
          Complete your donation
        </h2>
        <p className="mt-2 text-center text-muted">
          <span className="text-foreground font-semibold">${amount.toLocaleString()}</span>{" "}
          — enter your payment details below.
        </p>
        <div className="mt-8">
          <PaymentForm
            key={amount}
            amount={amount}
            onComplete={onComplete}
            onBack={() => setPhase("select")}
          />
        </div>
      </div>
    );
  }

  // Phase 1: amount selection via slider
  return (
    <div className="animate-fade-in-up max-w-xl mx-auto">
      <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-center">
        Choose your support
      </h2>
      <p className="mt-2 text-center text-muted">
        Slide to set your amount. You&apos;re in control.
      </p>

      <div className="mt-10 text-center">
        <span className="text-sm text-muted uppercase tracking-wide">Amount</span>
        <div className="mt-1 text-5xl font-bold font-display">
          ${amount.toLocaleString()}{" "}
          <span className="text-base font-normal text-muted">USD</span>
        </div>
      </div>

      <div className="mt-8">
        <input
          type="range"
          min={MIN}
          max={MAX}
          step={1}
          value={amount}
          onChange={(e) => setAmount(parseInt(e.target.value, 10))}
          className="donation-slider w-full"
          style={{
            background: `linear-gradient(to right, var(--primary) 0%, var(--primary) ${pct}%, var(--surface-2) ${pct}%, var(--surface-2) 100%)`,
          }}
          aria-label="Donation amount in USD"
        />
        <div className="mt-2 flex justify-between text-xs text-muted">
          <span>${MIN}</span>
          <span>${MAX.toLocaleString()}</span>
        </div>
      </div>

      {/* Quick nudge pills — set the slider, not separate presets */}
      <div className="mt-6 flex flex-wrap justify-center gap-2">
        {[5, 10, 25, 50, 100, 500].map((quick) => (
          <button
            key={quick}
            onClick={() => setAmount(quick)}
            className={[
              "rounded-full px-4 py-1.5 text-sm font-medium transition-all duration-200",
              amount === quick
                ? "bg-black text-white shadow-md"
                : "text-muted hover:text-accent",
            ].join(" ")}
          >
            ${quick}
          </button>
        ))}
      </div>

      <div className="mt-8 flex gap-3">
        <button
          onClick={onBack}
          className="rounded-full px-5 py-3.5 font-medium text-muted transition-colors hover:text-foreground"
        >
          Back
        </button>
        <button
          onClick={() => setPhase("pay")}
          disabled={amount < MIN}
          className="btn-action flex-1 px-6 py-3.5"
        >
          Continue to payment
        </button>
      </div>

      <p className="mt-4 text-center text-xs text-muted">
        Secure payment powered by Stripe
      </p>
    </div>
  );
}
