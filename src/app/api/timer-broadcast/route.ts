import { NextRequest } from "next/server";
import { getTimerBroadcast, broadcastTimer, broadcastStop, broadcastStopAll } from "@/lib/db";

// GET /api/timer-broadcast?type=countdown|duration
// Returns the latest broadcast for the given type. Pages poll this
// to detect when mission control pushes new settings.
export async function GET(request: NextRequest) {
  try {
    const type = request.nextUrl.searchParams.get("type") as "countdown" | "duration" | null;
    if (!type || (type !== "countdown" && type !== "duration")) {
      return Response.json({ error: "Type must be 'countdown' or 'duration'" }, { status: 400 });
    }
    const broadcast = await getTimerBroadcast(type);
    return Response.json({ broadcast });
  } catch (err) {
    console.error("Failed to fetch broadcast:", err);
    return Response.json({ broadcast: null }, { status: 200 });
  }
}

// POST /api/timer-broadcast
// Broadcast settings to all instances of the target page.
// Body: { type, hours, minutes, seconds, message?, auto_start }
export async function POST(request: NextRequest) {
  let body: {
    type?: unknown;
    hours?: unknown;
    minutes?: unknown;
    seconds?: unknown;
    message?: unknown;
    auto_start?: unknown;
  };

  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const type = String(body.type ?? "") as "countdown" | "duration";
  const hours = Math.max(0, Math.floor(Number(body.hours ?? 0)));
  const minutes = Math.max(0, Math.min(59, Math.floor(Number(body.minutes ?? 0))));
  const seconds = Math.max(0, Math.min(59, Math.floor(Number(body.seconds ?? 0))));
  const message = String(body.message ?? "").trim() || undefined;
  const autoStart = Boolean(body.auto_start);

  if (type !== "countdown" && type !== "duration") {
    return Response.json({ error: "Type must be 'countdown' or 'duration'" }, { status: 400 });
  }
  if (hours === 0 && minutes === 0 && seconds === 0) {
    return Response.json({ error: "Timer must be greater than zero" }, { status: 400 });
  }

  try {
    const broadcast = await broadcastTimer({
      type,
      hours,
      minutes,
      seconds,
      message,
      auto_start: autoStart,
    });
    return Response.json({ success: true, broadcast });
  } catch (err) {
    console.error("Failed to broadcast timer:", err);
    return Response.json({ error: "Could not broadcast timer" }, { status: 500 });
  }
}

// DELETE /api/timer-broadcast?type=countdown|duration
// Broadcast a stop command. If type is specified, stops only that type.
// If no type, stops both.
export async function DELETE(request: NextRequest) {
  try {
    const type = request.nextUrl.searchParams.get("type") as "countdown" | "duration" | null;
    if (type === "countdown" || type === "duration") {
      await broadcastStop(type);
    } else {
      await broadcastStopAll();
    }
    return Response.json({ success: true });
  } catch (err) {
    console.error("Failed to broadcast stop:", err);
    return Response.json({ error: "Could not broadcast stop" }, { status: 500 });
  }
}
