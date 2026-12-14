import { Redis } from "@upstash/redis";
import { NextRequest } from "next/server";

export const dynamic = "force-dynamic";

const noStoreHeaders = {
  "Cache-Control": "no-store, no-cache, must-revalidate, proxy-revalidate, max-age=0",
  Pragma: "no-cache",
  Expires: "0",
};

interface NowPlaying {
  title: string;
  artist: string;
  playing: boolean;
  currentTime: number;
  duration: number;
  updatedAt: string;
}

const key = "music:now-playing";
const redis = process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN
  ? new Redis({ url: process.env.UPSTASH_REDIS_REST_URL, token: process.env.UPSTASH_REDIS_REST_TOKEN })
  : null;
const fallback: { value: NowPlaying | null } = globalThis.__nowPlayingStore ?? { value: null };
globalThis.__nowPlayingStore = fallback;

export async function GET() {
  const value = redis ? await redis.get<NowPlaying | string>(key) : fallback.value;
  return Response.json({ nowPlaying: typeof value === "string" ? JSON.parse(value) : value }, { headers: noStoreHeaders });
}

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null) as { title?: unknown; artist?: unknown; playing?: unknown; currentTime?: unknown; duration?: unknown } | null;
  const value: NowPlaying = {
    title: String(body?.title ?? "").trim(),
    artist: String(body?.artist ?? "").trim(),
    playing: Boolean(body?.playing),
    currentTime: Number.isFinite(Number(body?.currentTime)) ? Math.max(0, Number(body?.currentTime)) : 0,
    duration: Number.isFinite(Number(body?.duration)) ? Math.max(0, Number(body?.duration)) : 0,
    updatedAt: new Date().toISOString(),
  };
  fallback.value = value;
  if (redis) await redis.set(key, JSON.stringify(value));
  return Response.json({ nowPlaying: value }, { headers: noStoreHeaders });
}

declare global {
  var __nowPlayingStore: { value: NowPlaying | null } | undefined;
}
