import { NextRequest } from "next/server";
import { getPlaylists, makePlaylist, normalizeSong, Playlist, savePlaylists } from "@/lib/music";

export const dynamic = "force-dynamic";

function authorized(request: NextRequest) {
  const expected = process.env.PLAYLIST_ADMIN_TOKEN;
  return Boolean(expected) && request.headers.get("x-playlist-token") === expected;
}

export async function GET() {
  return Response.json({ playlists: await getPlaylists() });
}

export async function POST(request: NextRequest) {
  if (!authorized(request)) return Response.json({ error: "Unauthorized" }, { status: 401 });
  const body = await request.json().catch(() => null) as { name?: unknown; description?: unknown } | null;
  const name = String(body?.name ?? "").trim();
  if (!name) return Response.json({ error: "Playlist name is required" }, { status: 400 });
  const playlists = await getPlaylists();
  const playlist = makePlaylist(name, String(body?.description ?? "").trim());
  playlists.push(playlist);
  await savePlaylists(playlists);
  return Response.json({ playlist }, { status: 201 });
}

export async function PUT(request: NextRequest) {
  if (!authorized(request)) return Response.json({ error: "Unauthorized" }, { status: 401 });
  const body = await request.json().catch(() => null) as (Partial<Playlist> & { playlists?: Playlist[] }) | null;
  const playlists = await getPlaylists();
  if (Array.isArray(body?.playlists)) {
    await savePlaylists(body.playlists.map((playlist) => ({ ...playlist, songs: playlist.songs.map(normalizeSong), updatedAt: new Date().toISOString() })));
    return Response.json({ playlists: body.playlists });
  }
  if (!body?.id || !body.name) return Response.json({ error: "Playlist id and name are required" }, { status: 400 });
  const index = playlists.findIndex((item) => item.id === body.id);
  if (index < 0) return Response.json({ error: "Playlist not found" }, { status: 404 });
  const current = playlists[index];
  const updated: Playlist = {
    ...current,
    ...body,
    name: String(body.name).trim(),
    description: String(body.description ?? current.description).trim(),
    crossfadeSeconds: Math.max(0, Math.min(12, Number(body.crossfadeSeconds ?? current.crossfadeSeconds))),
    songs: Array.isArray(body.songs) ? body.songs.map(normalizeSong) : current.songs,
    updatedAt: new Date().toISOString(),
  };
  playlists[index] = updated;
  await savePlaylists(playlists);
  return Response.json({ playlist: updated });
}

export async function DELETE(request: NextRequest) {
  if (!authorized(request)) return Response.json({ error: "Unauthorized" }, { status: 401 });
  const id = new URL(request.url).searchParams.get("id");
  if (!id) return Response.json({ error: "Playlist id is required" }, { status: 400 });
  const playlists = await getPlaylists();
  const next = playlists.filter((item) => item.id !== id);
  if (next.length === playlists.length) return Response.json({ error: "Playlist not found" }, { status: 404 });
  await savePlaylists(next);
  return Response.json({ success: true });
}
