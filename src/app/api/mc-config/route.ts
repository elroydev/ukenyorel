import { NextRequest } from "next/server";
import { getMissionControlConfig, saveMissionControlConfig } from "@/lib/db";

// GET /api/mc-config?type=countdown|duration
// Returns the last used mission control config for the given type.
export async function GET(request: NextRequest) {
  try {
    const type = request.nextUrl.searchParams.get("type") as "countdown" | "duration" | null;
    if (!type || (type !== "countdown" && type !== "duration")) {
      return Response.json({ error: "Type must be 'countdown' or 'duration'" }, { status: 400 });
    }
    const config = await getMissionControlConfig(type);
    return Response.json({ config });
  } catch (err) {
    console.error("Failed to fetch mc config:", err);
    return Response.json({ config: null }, { status: 200 });
  }
}

// POST /api/mc-config
// Save the last used mission control config.
export async function POST(request: NextRequest) {
  let body: Record<string, unknown>;

  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const type = String(body.type ?? "") as "countdown" | "duration";
  if (type !== "countdown" && type !== "duration") {
    return Response.json({ error: "Type must be 'countdown' or 'duration'" }, { status: 400 });
  }

  try {
    await saveMissionControlConfig({
      type,
      hours: Number(body.hours ?? 0),
      minutes: Number(body.minutes ?? 0),
      seconds: Number(body.seconds ?? 0),
      message: String(body.message ?? ""),
      autoStart: Boolean(body.autoStart ?? true),
      startTime: body.startTime ? String(body.startTime) : undefined,
      endTime: body.endTime ? String(body.endTime) : undefined,
    });
    return Response.json({ success: true });
  } catch (err) {
    console.error("Failed to save mc config:", err);
    return Response.json({ error: "Could not save config" }, { status: 500 });
  }
}
