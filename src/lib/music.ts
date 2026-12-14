import { Redis } from "@upstash/redis";

export type CopyrightStatus = "pending" | "clear" | "flagged" | "unavailable";

export interface Song {
  id: string;
  title: string;
  artist: string;
  url: string;
  thumbnail?: string;
  provider?: "youtube" | "soundcloud" | "audio" | "other";
  notes?: string;
  duration?: number;
  copyrightStatus: CopyrightStatus;
  detectionNote?: string;
  detectionHistory?: Array<{ provider: string; status: CopyrightStatus; note: string; confidence?: number | null; checkedAt: string }>;
  addedAt: string;
}

export interface Playlist {
  id: string;
  name: string;
  description: string;
  songs: Song[];
  crossfadeSeconds: number;
  createdAt: string;
  updatedAt: string;
}

const KEY = "music:playlists";
const redis = process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN
  ? new Redis({ url: process.env.UPSTASH_REDIS_REST_URL, token: process.env.UPSTASH_REDIS_REST_TOKEN })
  : null;

const fallback: { playlists: Playlist[] } = globalThis.__musicStore ?? { playlists: [] };
globalThis.__musicStore = fallback;

function parse(value: unknown): Playlist[] {
  if (!value) return [];
  if (typeof value === "string") return JSON.parse(value) as Playlist[];
  return value as Playlist[];
}

export async function getPlaylists(): Promise<Playlist[]> {
  if (!redis) return fallback.playlists;
  const value = await redis.get<Playlist[] | string>(KEY);
  return parse(value);
}

export async function savePlaylists(playlists: Playlist[]): Promise<void> {
  fallback.playlists = playlists;
  if (redis) await redis.set(KEY, JSON.stringify(playlists));
}

export function makePlaylist(name: string, description = ""): Playlist {
  const now = new Date().toISOString();
  return {
    id: crypto.randomUUID(),
    name,
    description,
    songs: [],
    crossfadeSeconds: 4,
    createdAt: now,
    updatedAt: now,
  };
}

export function normalizeSong(input: Partial<Song>): Song {
  return {
    id: input.id || crypto.randomUUID(),
    title: String(input.title || "Untitled track").trim(),
    artist: String(input.artist || "Unknown artist").trim(),
    url: String(input.url || "").trim(),
    thumbnail: input.thumbnail,
    provider: input.provider,
    notes: input.notes,
    duration: input.duration ? Number(input.duration) : undefined,
    copyrightStatus: input.copyrightStatus || "pending",
    detectionNote: input.detectionNote,
    detectionHistory: input.detectionHistory || [],
    addedAt: input.addedAt || new Date().toISOString(),
  };
}

declare global {
  var __musicStore: { playlists: Playlist[] } | undefined;
}
