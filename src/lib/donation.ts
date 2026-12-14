export type DonationStep = "welcome" | "donate" | "form" | "thank-you";

export type Platform = "twitch" | "kick";

export const PLATFORM_COLORS: Record<Platform, { bg: string; label: string }> = {
  twitch: { bg: "#0d0905", label: "#ffffff" },
  kick: { bg: "#0d0905", label: "#ffffff" },
};

export const PLATFORM_LABELS: Record<Platform, string> = {
  twitch: "Platform 1",
  kick: "Platform 2",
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
