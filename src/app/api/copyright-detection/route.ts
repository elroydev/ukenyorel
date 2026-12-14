import { NextRequest } from "next/server";
import { CopyrightStatus } from "@/lib/music";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null) as { url?: unknown; title?: unknown; artist?: unknown } | null;
  const url = String(body?.url ?? "").trim();
  if (!url) return Response.json({ error: "A direct audio URL is required" }, { status: 400 });

  try {
    new URL(url);
  } catch {
    return Response.json({ error: "Enter a valid URL" }, { status: 400 });
  }

  const providerUrl = process.env.COPYRIGHT_DETECTION_API_URL || "https://api.audd.io/";
  const providerToken = process.env.COPYRIGHT_DETECTION_API_KEY;
  if (!providerToken) {
    return Response.json({
      status: "pending" satisfies CopyrightStatus,
      confidence: null,
      note: "No licensed fingerprinting provider is configured yet. Keep this track in review until it is verified.",
      provider: "manual-review",
    });
  }

  const isAudD = providerUrl.includes("api.audd.io");
  const response = isAudD
    ? await fetch(providerUrl, {
        method: "POST",
        body: new URLSearchParams({ api_token: providerToken, url, return: "musicbrainz,apple_music,spotify" }),
      })
    : await fetch(providerUrl, {
        method: "POST",
        headers: { "content-type": "application/json", authorization: `Bearer ${providerToken}` },
        body: JSON.stringify({ url, title: body?.title, artist: body?.artist }),
      });

  if (!response.ok) return Response.json({ error: "The detection provider could not be reached" }, { status: 502 });
  const result = await response.json() as {
    status?: string;
    result?: { artist?: string; title?: string; album?: string; label?: string; isrc?: string; score?: number } | null;
    confidence?: number;
    note?: string;
  };

  if (isAudD) {
    const match = result.status === "success" ? result.result : null;
    return Response.json({
      status: match ? "flagged" satisfies CopyrightStatus : "pending" satisfies CopyrightStatus,
      confidence: match?.score ?? null,
      note: match ? `Recognized as ${match.artist || "Unknown artist"} — ${match.title || "Unknown title"}. Recognition is a copyright signal, not legal clearance.` : "No confident match was found. Keep this track in manual review.",
      provider: "audd",
      match: match || null,
    });
  }

  return Response.json({
    status: result.status === "clear" || result.status === "flagged" || result.status === "unavailable" ? result.status : "pending",
    confidence: result.confidence ?? null,
    note: result.note || "Provider returned no explanation.",
    provider: "configured",
  });
}
