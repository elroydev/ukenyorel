import { NextRequest } from "next/server";
import { getShowBuilderState, saveShowBuilderState, ShowBuilderState } from "@/lib/showbuilder";

export const dynamic = "force-dynamic";

export async function GET() {
  return Response.json(await getShowBuilderState());
}

export async function PUT(request: NextRequest) {
  const body = await request.json().catch(() => null) as ShowBuilderState | null;
  if (!body || !Array.isArray(body.blocks) || !Array.isArray(body.schedule)) return Response.json({ error: "Invalid showbuilder state" }, { status: 400 });
  await saveShowBuilderState(body);
  return Response.json(body);
}
