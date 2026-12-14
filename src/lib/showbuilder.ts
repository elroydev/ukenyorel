import { Redis } from "@upstash/redis";

export interface ShowBlock {
  id: string;
  name: string;
  durationMinutes: number;
  color: string;
  createdAt: string;
}

export interface ScheduledBlock {
  id: string;
  blockId?: string;
  playlistId?: string;
  startMinute: number;
  durationMinutes: number;
  notes?: string;
}

export interface ShowBuilderState {
  blocks: ShowBlock[];
  schedule: ScheduledBlock[];
  startMinute: number;
  endMinute: number;
  endDayOffset: 0 | 1;
}

const key = "showbuilder:state";
const redis = process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN
  ? new Redis({ url: process.env.UPSTASH_REDIS_REST_URL, token: process.env.UPSTASH_REDIS_REST_TOKEN })
  : null;
const fallback: { state: ShowBuilderState } = globalThis.__showBuilderStore ?? { state: { blocks: [], schedule: [], startMinute: 0, endMinute: 1440, endDayOffset: 0 } };
globalThis.__showBuilderStore = fallback;

export async function getShowBuilderState(): Promise<ShowBuilderState> {
  const value = redis ? await redis.get<ShowBuilderState | string>(key) : fallback.state;
  if (!value) return fallback.state;
  const parsed = typeof value === "string" ? JSON.parse(value) as Partial<ShowBuilderState> : value as Partial<ShowBuilderState>;
  return { blocks: parsed.blocks || [], schedule: parsed.schedule || [], startMinute: parsed.startMinute ?? 0, endMinute: parsed.endMinute ?? 1440, endDayOffset: parsed.endDayOffset ?? 0 };
}

export async function saveShowBuilderState(state: ShowBuilderState) {
  fallback.state = state;
  if (redis) await redis.set(key, JSON.stringify(state));
}

declare global {
  var __showBuilderStore: { state: ShowBuilderState } | undefined;
}
