import { NextRequest } from "next/server";
import { notifySongSubmission } from "@/lib/connecteam";

// POST /api/song-recommendation
// Receives a song recommendation from the public form and forwards it
// to Connecteam as a private message.
//
// Body: {
//   platform: "twitch" | "kick",
//   username: string,
//   song: string,
//   link: string
// }

export async function POST(request: NextRequest) {
  let body: {
    platform?: unknown;
    username?: unknown;
    song?: unknown;
    link?: unknown;
  };

  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const platform = String(body.platform ?? "");
  const username = String(body.username ?? "").trim();
  const song = String(body.song ?? "").trim();
  const link = String(body.link ?? "").trim();

  if (platform !== "twitch" && platform !== "kick") {
    return Response.json({ error: "Platform must be 'twitch' or 'kick'" }, { status: 400 });
  }
  if (username.length < 2) {
    return Response.json({ error: "Username must be at least 2 characters" }, { status: 400 });
  }
  if (song.length < 1) {
    return Response.json({ error: "Song name is required" }, { status: 400 });
  }

  try {
    await notifySongSubmission({ platform, username, song, link });
    return Response.json({ success: true });
  } catch (err) {
    console.error("Failed to send song recommendation:", err);
    return Response.json({ error: "Could not send recommendation" }, { status: 500 });
  }
}
