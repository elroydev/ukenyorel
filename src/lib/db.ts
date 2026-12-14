import { Redis } from "@upstash/redis";
import { getSupabase } from "@/lib/supabase";

const redis = new Redis({
  url: process.env.UPSTASH_REDIS_REST_URL!,
  token: process.env.UPSTASH_REDIS_REST_TOKEN!,
});

// Donations are stored in Supabase (Postgres) for long-term records.
// Upstash Redis holds the running total for the goal bar and the set of
// payment intents already counted, so the total can be updated atomically.
//
// Redis keys:
//   donation:total     — running total in cents
//   donation:credited  — set of payment intent IDs already added to the total
//
// Supabase table: donations (see supabase/schema.sql)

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

const CREDIT_SCRIPT = `
local added = redis.call('SADD', KEYS[1], ARGV[1])
if added == 1 then redis.call('INCRBY', KEYS[2], ARGV[2]) end
return added
`;

/** Record a successful Stripe payment. The total is credited in one atomic
 *  Redis script, so concurrent webhook retries can't add the same payment
 *  twice. The Supabase row is upserted afterwards and is safe to repeat. */
export async function insertDonation(
  paymentIntentId: string,
  amountCents: number,
  currency: string,
): Promise<void> {
  await redis.eval(CREDIT_SCRIPT, ["donation:credited", "donation:total"], [paymentIntentId, amountCents]);

  const { error } = await getSupabase()
    .from("donations")
    .upsert(
      { stripe_payment_intent_id: paymentIntentId, amount_cents: amountCents, currency },
      { onConflict: "stripe_payment_intent_id" },
    );
  if (error) throw error;
}

/** Attach supporter info to a donation, matched by PaymentIntent ID. Creates
 *  the row if the webhook hasn't arrived yet; the amount is set later by the
 *  webhook and left untouched here. */
export async function updateSupporterInfo(
  paymentIntentId: string,
  platform: string,
  username: string,
  discord: string,
  note: string,
): Promise<void> {
  const { error } = await getSupabase()
    .from("donations")
    .upsert(
      { stripe_payment_intent_id: paymentIntentId, platform, username, discord, note },
      { onConflict: "stripe_payment_intent_id" },
    );
  if (error) throw error;
}

/** Get the total amount raised in USD. */
export async function getTotalRaised(): Promise<number> {
  const totalCents = await redis.get<number>("donation:total");
  return (totalCents ?? 0) / 100;
}

/** Get recent donations, most recent first. Used by the future dashboard. */
export async function getRecentDonations(limit = 50): Promise<DonationRecord[]> {
  const { data, error } = await getSupabase()
    .from("donations")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(limit);
  if (error) throw error;
  return (data ?? []) as DonationRecord[];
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
