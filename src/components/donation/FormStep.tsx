"use client";

import { useState } from "react";
import { Platform, SupporterInfo, DonationDetails, PLATFORM_COLORS } from "@/lib/donation";
import { submitSupporterInfo } from "@/lib/donation-api";

interface Props {
  donation: DonationDetails;
  onBack: () => void;
  onSubmit: (info: SupporterInfo) => void;
}

export function FormStep({ donation, onBack, onSubmit }: Props) {
  const [platform, setPlatform] = useState<Platform>("twitch");
  const [username, setUsername] = useState("");
  const [discord, setDiscord] = useState("");
  const [note, setNote] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [touched, setTouched] = useState(false);

  const usernameValid = username.trim().length >= 2;
  const discordValid = discord.trim().length >= 2;
  const formValid = usernameValid && discordValid;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setTouched(true);
    if (!formValid) return;
    setSubmitting(true);

    const info: SupporterInfo = {
      platform,
      username: username.trim(),
      discord: discord.trim(),
      note: note.trim(),
    };

    // Persist supporter info to the database, attached to the donation record.
    // Fire-and-forget — don't block the thank-you screen if this fails, but
    // log it so the info can be reconciled later.
    submitSupporterInfo({
      paymentIntentId: donation.transactionId,
      amount: donation.amount,
      platform: info.platform,
      username: info.username,
      discord: info.discord,
      note: info.note,
    }).catch((err) => {
      console.error("Failed to submit supporter info:", err);
    });

    onSubmit(info);
  };

  return (
    <div className="animate-fade-in-up max-w-xl mx-auto">
      <div className="text-center">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-success/15 text-success text-xl ring-1 ring-success/30">
          ✓
        </div>
        <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">
          Donation received — ${donation.amount.toFixed(2)}
        </h2>
        <p className="mt-2 text-muted">
          One last step: tell us who you are so we can thank you and shout you
          out.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="mt-8 space-y-6">
        <div>
          <label className="text-sm font-medium">Platform</label>
          <div className="mt-2 grid grid-cols-2 gap-2.5">
            {(["twitch", "kick"] as Platform[]).map((p) => {
              const selected = platform === p;
              const colors = PLATFORM_COLORS[p];
              return (
                <button
                  key={p}
                  type="button"
                  onClick={() => setPlatform(p)}
                  style={
                    selected
                      ? { backgroundColor: colors.bg, color: colors.label }
                      : undefined
                  }
                  className={[
                    "rounded-full py-3 font-semibold capitalize transition-all duration-200",
                    selected
                      ? "shadow-lg"
                      : "text-muted hover:text-accent",
                  ].join(" ")}
                >
                  {p}
                </button>
              );
            })}
          </div>
        </div>

        <Field
          label={`${platform === "twitch" ? "Twitch" : "Kick"} username`}
          value={username}
          onChange={setUsername}
          placeholder={`your${platform === "twitch" ? "twitch" : "kick"}name`}
          error={touched && !usernameValid ? "Enter at least 2 characters" : undefined}
        />

        <Field
          label="Discord username"
          value={discord}
          onChange={setDiscord}
          placeholder="username or username#1234"
          error={touched && !discordValid ? "Enter at least 2 characters" : undefined}
        />

        <div>
          <label className="text-sm font-medium">
            Note <span className="text-muted">(optional)</span>
          </label>
          <textarea
            value={note}
            onChange={(e) => setNote(e.target.value)}
            rows={4}
            maxLength={500}
            placeholder="Leave a message — a joke, a request, or just hi."
            className="mt-2 w-full resize-none rounded-3xl bg-surface/60 px-5 py-4 text-foreground outline-none transition-colors placeholder:text-muted/60 focus:bg-surface"
          />
          <div className="mt-1.5 text-right text-xs text-muted">{note.length}/500</div>
        </div>

        <div className="flex gap-3">
          <button
            type="button"
            onClick={onBack}
            disabled={submitting}
            className="rounded-full px-5 py-4 font-medium text-muted transition-colors hover:text-foreground disabled:opacity-50"
          >
            Back
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="btn-action flex-1 px-6 py-4"
          >
            {submitting ? "Sending…" : "Send"}
          </button>
        </div>
      </form>
    </div>
  );
}

interface FieldProps {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  error?: string;
}

function Field({ label, value, onChange, placeholder, error }: FieldProps) {
  return (
    <div>
      <label className="text-sm font-medium">{label}</label>
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className={[
          "mt-2 w-full rounded-full bg-surface/60 px-5 py-3.5 text-foreground outline-none transition-colors placeholder:text-muted/60",
          error ? "ring-1 ring-red-500/70 focus:bg-surface" : "focus:bg-surface",
        ].join(" ")}
      />
      {error && <p className="mt-1.5 px-4 text-xs text-red-400">{error}</p>}
    </div>
  );
}
