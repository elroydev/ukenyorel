import { Redis } from "@upstash/redis";

// Database access layer for donations.
// Uses Upstash Redis — requires UPSTASH_REDIS_REST_URL and
// UPSTASH_REDIS_REST_TOKEN env vars.
// Get them from https://console.upstash.com (create a free Redis DB).

const redis = new Redis({
  url: process.env.UPSTASH_REDIS_REST_URL!,
  token: process.env.UPSTASH_REDIS_REST_TOKEN!,
});

// Keys:
//   donation:total           — atomic counter for total cents raised
//   donation:{piId}          — JSON record for each donation
//   donation:ids             — set of all payment intent IDs

export interface DonationRecord {
  stripe_payment_intent_id: string;
  amount_cents: number;
  amount_usd: number;
  currency: string;
  platform: string | null;
  username: string | null;
  discord: string | null;
  note: string | null;
  created_at: string;
}

/** Insert a donation from a Stripe webhook event. Idempotent — if the
 *  payment_intent_id already exists with a non-zero amount, skips (Stripe
 *  may retry webhooks). If it exists as a placeholder (amount_cents: 0,
 *  created by the supporter form before the webhook fired), updates the
 *  amount and increments the total. */
export async function insertDonation(
  paymentIntentId: string,
  amountCents: number,
  currency: string,
): Promise<void> {
  const exists = await redis.sismember("donation:ids", paymentIntentId);

  if (exists) {
    // Check if this is a placeholder (amount_cents: 0) from the supporter form
    const raw = await redis.get<string>(`donation:${paymentIntentId}`);
    if (raw) {
      const existing = (typeof raw === "string" ? JSON.parse(raw) : raw) as DonationRecord;
      if (existing.amount_cents > 0) {
        // Already fully recorded — skip (idempotency for webhook retries)
        return;
      }
      // Placeholder — update the amount and increment the total
      existing.amount_cents = amountCents;
      existing.amount_usd = amountCents / 100;
      existing.currency = currency;
      await redis.set(`donation:${paymentIntentId}`, JSON.stringify(existing));
      await redis.incrby("donation:total", amountCents);
      return;
    }
  }

  const record: DonationRecord = {
    stripe_payment_intent_id: paymentIntentId,
    amount_cents: amountCents,
    amount_usd: amountCents / 100,
    currency,
    platform: null,
    username: null,
    discord: null,
    note: null,
    created_at: new Date().toISOString(),
  };

  // Store the record, add to the ID set, and increment the total
  await redis.set(`donation:${paymentIntentId}`, JSON.stringify(record));
  await redis.sadd("donation:ids", paymentIntentId);
  await redis.incrby("donation:total", amountCents);
}

/** Attach supporter info (platform, username, discord, note) to an existing
 *  donation record, matched by the Stripe PaymentIntent ID. If the record
 *  doesn't exist yet (e.g. webhook hasn't fired), create a placeholder. */
export async function updateSupporterInfo(
  paymentIntentId: string,
  platform: string,
  username: string,
  discord: string,
  note: string,
): Promise<void> {
  const raw = await redis.get<string>(`donation:${paymentIntentId}`);

  let record: DonationRecord;
  if (!raw) {
    // Webhook hasn't fired yet — create a placeholder record so the
    // supporter info isn't lost. The webhook will update the amount later.
    record = {
      stripe_payment_intent_id: paymentIntentId,
      amount_cents: 0,
      amount_usd: 0,
      currency: "usd",
      platform: null,
      username: null,
      discord: null,
      note: null,
      created_at: new Date().toISOString(),
    };
    await redis.sadd("donation:ids", paymentIntentId);
  } else {
    record = (typeof raw === "string" ? JSON.parse(raw) : raw) as DonationRecord;
  }

  record.platform = platform;
  record.username = username;
  record.discord = discord;
  record.note = note;

  await redis.set(`donation:${paymentIntentId}`, JSON.stringify(record));
}

/** Get the total amount raised in USD. */
export async function getTotalRaised(): Promise<number> {
  const totalCents = await redis.get<number>("donation:total");
  return (totalCents ?? 0) / 100;
}

/** Get recent donations, most recent first. Used by the future dashboard. */
export async function getRecentDonations(limit = 50): Promise<DonationRecord[]> {
  const ids = await redis.smembers("donation:ids");
  if (!ids || ids.length === 0) return [];

  const keys = ids.map((id) => `donation:${id}`);
  const records = await redis.mget(...keys) as (string | object | null)[];

  const donations = records
    .filter((r): r is string | object => r !== null)
    .map((r) => (typeof r === "string" ? (JSON.parse(r) as DonationRecord) : (r as DonationRecord)))
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
    .slice(0, limit);

  return donations;
}

// ─── Timer Settings ───────────────────────────────────────────────
// Keys:
//   timer:settings       — set of all timer setting names
//   timer:setting:{name} — JSON record for each timer setting

export interface TimerSetting {
  name: string;
  type: "countdown" | "duration";
  hours: number;
  minutes: number;
  seconds: number;
  message?: string;
  created_at: string;
}

/** Save a timer setting to the database. Overwrites if the name exists. */
export async function saveTimerSetting(setting: TimerSetting): Promise<void> {
  await redis.set(`timer:setting:${setting.name}`, JSON.stringify(setting));
  await redis.sadd("timer:settings", setting.name);
}

/** Get all saved timer setting names. */
export async function getTimerSettingNames(): Promise<string[]> {
  const names = await redis.smembers("timer:settings");
  return names ?? [];
}

/** Get a specific timer setting by name. Returns null if not found. */
export async function getTimerSetting(name: string): Promise<TimerSetting | null> {
  const raw = await redis.get<string>(`timer:setting:${name}`);
  if (!raw) return null;
  return (typeof raw === "string" ? JSON.parse(raw) : raw) as TimerSetting;
}

/** Get all timer settings, optionally filtered by type. */
export async function getAllTimerSettings(type?: "countdown" | "duration"): Promise<TimerSetting[]> {
  const names = await redis.smembers("timer:settings");
  if (!names || names.length === 0) return [];

  const keys = names.map((n) => `timer:setting:${n}`);
  const records = await redis.mget(...keys) as (string | object | null)[];

  const settings = records
    .filter((r): r is string | object => r !== null)
    .map((r) => (typeof r === "string" ? (JSON.parse(r) as TimerSetting) : (r as TimerSetting)))
    .filter((s) => !type || s.type === type)
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());

  return settings;
}

// ─── Timer Broadcast (Mission Control) ────────────────────────────
// Keys:
//   timer:broadcast:{type} — latest broadcast for countdown/duration
//   timer:broadcast:seq    — global sequence number for change detection

export interface TimerBroadcast {
  type: "countdown" | "duration";
  hours: number;
  minutes: number;
  seconds: number;
  message?: string;
  auto_start: boolean;
  stop?: boolean;
  broadcast_at: string;
  seq: number;
}

/** Broadcast timer settings to all instances of a page. */
export async function broadcastTimer(broadcast: Omit<TimerBroadcast, "broadcast_at" | "seq">): Promise<TimerBroadcast> {
  const seq = await redis.incr("timer:broadcast:seq");
  const full: TimerBroadcast = {
    ...broadcast,
    broadcast_at: new Date().toISOString(),
    seq,
  };
  await redis.set(`timer:broadcast:${broadcast.type}`, JSON.stringify(full));
  return full;
}

/** Broadcast a stop command to all instances of a specific page type. */
export async function broadcastStop(type: "countdown" | "duration"): Promise<void> {
  const seq = await redis.incr("timer:broadcast:seq");
  const stopBroadcast: TimerBroadcast = {
    type,
    hours: 0,
    minutes: 0,
    seconds: 0,
    auto_start: false,
    stop: true,
    broadcast_at: new Date().toISOString(),
    seq,
  };
  await redis.set(`timer:broadcast:${type}`, JSON.stringify(stopBroadcast));
}

/** Broadcast a stop command to all instances of both page types. */
export async function broadcastStopAll(): Promise<void> {
  await broadcastStop("countdown");
  await broadcastStop("duration");
}

/** Get the latest broadcast for a type. Returns null if none. */
export async function getTimerBroadcast(type: "countdown" | "duration"): Promise<TimerBroadcast | null> {
  const raw = await redis.get<string>(`timer:broadcast:${type}`);
  if (!raw) return null;
  return (typeof raw === "string" ? JSON.parse(raw) : raw) as TimerBroadcast;
}

// ─── Mission Control Last Config ──────────────────────────────────
// Keys:
//   mc:config:{type} — last used config for countdown/duration cards

export interface MissionControlConfig {
  type: "countdown" | "duration";
  hours: number;
  minutes: number;
  seconds: number;
  message: string;
  autoStart: boolean;
  startTime?: string;
  endTime?: string;
  saved_at: string;
}

/** Save the last used mission control config for a type. */
export async function saveMissionControlConfig(config: Omit<MissionControlConfig, "saved_at">): Promise<void> {
  const full: MissionControlConfig = {
    ...config,
    saved_at: new Date().toISOString(),
  };
  await redis.set(`mc:config:${config.type}`, JSON.stringify(full));
}

/** Get the last used mission control config for a type. Returns null if none. */
export async function getMissionControlConfig(type: "countdown" | "duration"): Promise<MissionControlConfig | null> {
  const raw = await redis.get<string>(`mc:config:${type}`);
  if (!raw) return null;
  return (typeof raw === "string" ? JSON.parse(raw) : raw) as MissionControlConfig;
}
