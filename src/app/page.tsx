"use client";

import { useState, useEffect } from "react";
import {
  DonationStep,
  DonationDetails,
  SupporterInfo,
  GOAL_AMOUNT,
} from "@/lib/donation";
import { fetchTotalRaised } from "@/lib/donation-api";
import { StepProgress } from "@/components/donation/StepProgress";
import { WelcomeStep } from "@/components/donation/WelcomeStep";
import { DonateStep } from "@/components/donation/DonateStep";
import { FormStep } from "@/components/donation/FormStep";
import { ThankYouStep } from "@/components/donation/ThankYouStep";
import { PublicNav } from "@/components/navigation/PublicNav";

export default function Home() {
  const [step, setStep] = useState<DonationStep>("welcome");
  const [donation, setDonation] = useState<DonationDetails | null>(null);
  const [supporter, setSupporter] = useState<SupporterInfo | null>(null);
  // Live raised total — fetched from the server on load so it's accurate
  // across all devices and sessions. In-session donations are added on top.
  const [raised, setRaised] = useState<number>(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchTotalRaised()
      .then((data) => setRaised(data.raised))
      .catch(() => setRaised(0))
      .finally(() => setLoading(false));
  }, []);

  const reset = () => {
    setStep("welcome");
    setDonation(null);
    setSupporter(null);
  };

  return (
    <main className="relative z-10 flex min-h-screen flex-col">
      <header className="w-full border-b border-border/40">
        <div className="flex items-center justify-between px-6 py-5">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-primary text-sm font-bold text-on-primary font-display">
              y
            </span>
            <span className="font-semibold tracking-tight font-display">stream support</span>
          </div>
          <PublicNav />
        </div>
      </header>

      <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col px-5 py-8 sm:py-12">
        <div className="mb-10">
          <StepProgress current={step} />
        </div>

        <div className="flex flex-1 items-center justify-center py-6">
          {loading ? (
            <div className="text-center text-muted">
              <div className="inline-block h-6 w-6 animate-spin rounded-full border-2 border-border border-t-accent" />
              <p className="mt-3 text-sm">Loading…</p>
            </div>
          ) : (
            <>
              {step === "welcome" && (
                <WelcomeStep
                  raised={raised}
                  goal={GOAL_AMOUNT}
                  onContinue={() => setStep("donate")}
                />
              )}

              {step === "donate" && (
                <DonateStep
                  onBack={() => setStep("welcome")}
                  onComplete={(details) => {
                    setDonation(details);
                    setRaised((prev) => prev + details.amount);
                    setStep("form");
                  }}
                />
              )}

              {step === "form" && donation && (
                <FormStep
                  donation={donation}
                  onBack={() => setStep("donate")}
                  onSubmit={(info) => {
                    setSupporter(info);
                    setStep("thank-you");
                  }}
                />
              )}

              {step === "thank-you" && donation && supporter && (
                <ThankYouStep
                  donation={donation}
                  supporter={supporter}
                  raised={raised}
                  goal={GOAL_AMOUNT}
                  onBack={() => setStep("form")}
                  onRestart={reset}
                />
              )}
            </>
          )}
        </div>
      </div>

      <footer className="w-full border-t border-border/40 px-5 py-4 text-center text-xs text-muted">
        Made with 💜 for the community
      </footer>
    </main>
  );
}
