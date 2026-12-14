export type DonationStep = "welcome" | "donate" | "form" | "thank-you";

export type Platform = "twitch" | "kick";

// Platform brand colors for the platform selector pill.
// Contrast-verified: white on twitch purple = 4.64:1 (text-safe);
// dark bg on kick green = 14.46:1 (text-safe). Kick's bright green can't take
// white text (1.37:1), so it uses the page bg color as its label.
export const PLATFORM_COLORS: Record<Platform, { bg: string; label: string }> = {
  twitch: { bg: "#9146FF", label: "#ffffff" },
  kick: { bg: "#53FC18", label: "#0d0905" },
};

// Goal amount in USD. Hardcoded for now — the dashboard will make this
// configurable later. The raised total is fetched live from the database
// via GET /api/donations/total — see src/lib/donation-api.ts.
export const GOAL_AMOUNT = 25000;

export interface DonationDetails {
  amount: number;
  currency: string;
  transactionId: string;
  completedAt: string;
}

export interface SupporterInfo {
  platform: Platform;
  username: string;
  discord: string;
  note: string;
}

export interface DonationState {
  step: DonationStep;
  donation: DonationDetails | null;
  supporter: SupporterInfo | null;
}
