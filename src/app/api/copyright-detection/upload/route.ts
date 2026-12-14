import { NextRequest } from "next/server";
import type { CopyrightStatus } from "@/lib/music";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  const form = await request.formData();
  const file = form.get("file");
  const token = process.env.COPYRIGHT_DETECTION_API_KEY;
  if (!(file instanceof Blob)) return Response.json({ error: "An audio recording is required" }, { status: 400 });
  if (!token) return Response.json({ status: "pending" satisfies CopyrightStatus, note: "No AudD token is configured." });

  const payload = new FormData();
  payload.append("api_token", token);
  payload.append("file", file, "playback-scan.webm");
  payload.append("return", "musicbrainz,apple_music,spotify");
  const response = await fetch(process.env.COPYRIGHT_DETECTION_API_URL || "https://api.audd.io/", { method: "POST", body: payload });
  if (!response.ok) return Response.json({ error: "AudD could not analyze the recording" }, { status: 502 });
  const result = await response.json() as { status?: string; result?: { artist?: string; title?: string; album?: string; label?: string; isrc?: string; score?: number } | null };
  const match = result.status === "success" ? result.result : null;
  return Response.json({
    status: match ? "flagged" satisfies CopyrightStatus : "pending" satisfies CopyrightStatus,
    confidence: match?.score ?? null,
    match: match || null,
    note: match ? `Recognized as ${match.artist || "Unknown artist"} — ${match.title || "Unknown title"}. Recognition is a copyright signal, not legal clearance.` : "No confident match was found. Keep this track in manual review.",
    provider: "audd-audio-capture",
  });
}
