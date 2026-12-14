import { NextRequest } from "next/server";
import { getAllTimerSettings, saveTimerSetting } from "@/lib/db";

// GET /api/timer-settings?type=countdown|duration
// Returns all saved timer settings, optionally filtered by type.
export async function GET(request: NextRequest) {
  try {
    const type = request.nextUrl.searchParams.get("type") as "countdown" | "duration" | null;
    const settings = await getAllTimerSettings(type ?? undefined);
    return Response.json({ settings });
  } catch (err) {
    console.error("Failed to fetch timer settings:", err);
    return Response.json({ settings: [] }, { status: 200 });
  }
}

// POST /api/timer-settings
// Save a timer setting. Body: TimerSetting (without created_at).
export async function POST(request: NextRequest) {
  let body: {
    name?: unknown;
    type?: unknown;
    hours?: unknown;
    minutes?: unknown;
    seconds?: unknown;
    message?: unknown;
  };

  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const name = String(body.name ?? "").trim();
  const type = String(body.type ?? "") as "countdown" | "duration";
  const hours = Math.max(0, Math.floor(Number(body.hours ?? 0)));
  const minutes = Math.max(0, Math.min(59, Math.floor(Number(body.minutes ?? 0))));
  const seconds = Math.max(0, Math.min(59, Math.floor(Number(body.seconds ?? 0))));
  const message = String(body.message ?? "").trim() || undefined;

  if (!name) {
    return Response.json({ error: "Setting name is required" }, { status: 400 });
  }
  if (type !== "countdown" && type !== "duration") {
    return Response.json({ error: "Type must be 'countdown' or 'duration'" }, { status: 400 });
  }
  if (hours === 0 && minutes === 0 && seconds === 0) {
    return Response.json({ error: "Timer must be greater than zero" }, { status: 400 });
  }

  try {
    await saveTimerSetting({
      name,
      type,
      hours,
      minutes,
      seconds,
      message,
      created_at: new Date().toISOString(),
    });
    return Response.json({ success: true });
  } catch (err) {
    console.error("Failed to save timer setting:", err);
    return Response.json({ error: "Could not save timer setting" }, { status: 500 });
  }
}
