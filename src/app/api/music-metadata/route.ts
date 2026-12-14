import { lookup } from "node:dns/promises";
import { isIP } from "node:net";
import { NextRequest } from "next/server";

export const dynamic = "force-dynamic";

function isPrivateAddress(address: string) {
  if (isIP(address) === 6) return address === "::1" || address.toLowerCase().startsWith("fe80:") || address.toLowerCase().startsWith("fc") || address.toLowerCase().startsWith("fd");
  const parts = address.split(".").map(Number);
  return parts.length === 4 && (parts[0] === 10 || parts[0] === 127 || (parts[0] === 172 && parts[1] >= 16 && parts[1] <= 31) || (parts[0] === 192 && parts[1] === 168) || parts[0] === 0);
}

async function safeUrl(raw: string) {
  const url = new URL(raw);
  if (url.protocol !== "http:" && url.protocol !== "https:") throw new Error("Only HTTP and HTTPS URLs are supported");
  const addresses = await lookup(url.hostname, { all: true });
  if (addresses.some(({ address }) => isPrivateAddress(address))) throw new Error("Private network URLs are not allowed");
  return url;
}

function metadata(html: string, property: string) {
  const pattern = new RegExp(`<meta[^>]+(?:property|name)=["']${property}["'][^>]+content=["']([^"']+)["'][^>]*>`, "i");
  const reversePattern = new RegExp(`<meta[^>]+content=["']([^"']+)["'][^>]+(?:property|name)=["']${property}["'][^>]*>`, "i");
  return (html.match(pattern)?.[1] || html.match(reversePattern)?.[1] || "").trim();
}

function stripMarkup(value: string) {
  return value.replace(/<[^>]+>/g, "").replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#39;/g, "'").trim();
}

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null) as { url?: unknown } | null;
  const raw = String(body?.url ?? "").trim();
  if (!raw) return Response.json({ error: "A URL is required" }, { status: 400 });

  try {
    const submitted = await safeUrl(raw);
    const youtubeId = submitted.hostname.endsWith("youtube.com") || submitted.hostname === "youtu.be"
      ? submitted.hostname === "youtu.be" ? submitted.pathname.slice(1) : submitted.searchParams.get("v")
      : null;

    if (youtubeId && /^[a-zA-Z0-9_-]{11}$/.test(youtubeId)) {
      const oembedUrl = `https://www.youtube.com/oembed?url=${encodeURIComponent(submitted.toString())}&format=json`;
      const oembedResponse = await fetch(oembedUrl, { signal: AbortSignal.timeout(8000) });
      if (!oembedResponse.ok) return Response.json({ error: "YouTube metadata could not be read" }, { status: 422 });
      const oembed = await oembedResponse.json() as { title?: string; author_name?: string; thumbnail_url?: string };
      
      // Try to fetch duration from YouTube page
      let duration: number | undefined;
      try {
        const pageResponse = await fetch(`https://www.youtube.com/watch?v=${youtubeId}`, { signal: AbortSignal.timeout(8000) });
        if (pageResponse.ok) {
          const pageHtml = await pageResponse.text();
          // Look for duration in various formats (ISO 8601, seconds, etc.)
          const durationMatch = pageHtml.match(/"duration":"?(\d+)"?/) || pageHtml.match(/duration["\s:]*(\d+)/i);
          if (durationMatch) duration = parseInt(durationMatch[1], 10);
        }
      } catch {
        // Silent fail - duration is optional
      }
      
      return Response.json({
        title: oembed.title || "",
        artist: (oembed.author_name || "").replace(/\s*-\s*Topic$/i, ""),
        thumbnail: oembed.thumbnail_url || `https://i.ytimg.com/vi/${youtubeId}/hqdefault.jpg`,
        source: "youtube",
        playable: false,
        externalUrl: submitted.toString(),
        duration,
      });
    }

    if (submitted.hostname === "soundcloud.com" || submitted.hostname === "m.soundcloud.com") {
      const oembedUrl = `https://soundcloud.com/oembed?format=json&url=${encodeURIComponent(submitted.toString())}`;
      const oembedResponse = await fetch(oembedUrl, { signal: AbortSignal.timeout(8000) });
      if (!oembedResponse.ok) return Response.json({ error: "SoundCloud metadata could not be read" }, { status: 422 });
      const oembed = await oembedResponse.json() as { title?: string; author_name?: string; thumbnail_url?: string };
      
      // Try to fetch duration from SoundCloud page
      let duration: number | undefined;
      try {
        const pageResponse = await fetch(submitted.toString(), { signal: AbortSignal.timeout(8000) });
        if (pageResponse.ok) {
          const pageHtml = await pageResponse.text();
          // Look for duration in milliseconds in SoundCloud's data
          const durationMatch = pageHtml.match(/"duration":(\d+)/) || pageHtml.match(/duration["\s:]*(\d+)/i);
          if (durationMatch) duration = Math.round(parseInt(durationMatch[1], 10) / 1000); // Convert ms to seconds
        }
      } catch {
        // Silent fail - duration is optional
      }
      
      return Response.json({ title: oembed.title || "", artist: oembed.author_name || "", thumbnail: oembed.thumbnail_url || "", source: "soundcloud", playable: true, externalUrl: submitted.toString(), duration });
    }

    let target = submitted;
    let response: Response | null = null;
    for (let attempt = 0; attempt < 3; attempt += 1) {
      response = await fetch(target, { redirect: "manual", headers: { accept: "text/html,audio/*;q=0.9,*/*;q=0.1" }, signal: AbortSignal.timeout(8000) });
      if (![301, 302, 303, 307, 308].includes(response.status)) break;
      const location = response.headers.get("location");
      if (!location) break;
      target = await safeUrl(new URL(location, target).toString());
    }
    if (!response?.ok) return Response.json({ error: "The link could not be read" }, { status: 422 });

    const contentType = response.headers.get("content-type") || "";
    const finalPath = decodeURIComponent(target.pathname.split("/").pop() || "").replace(/\.[a-z0-9]{2,5}$/i, "").replace(/[-_]+/g, " ").trim();
    if (!contentType.includes("text/html")) return Response.json({ title: finalPath, artist: "", source: "filename" });

    const html = (await response.text()).slice(0, 1_000_000);
    const title = stripMarkup(metadata(html, "og:title") || metadata(html, "twitter:title") || html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] || finalPath);
    const artist = stripMarkup(metadata(html, "music:musician") || metadata(html, "author") || metadata(html, "twitter:creator"));
    return Response.json({ title, artist, source: "page-metadata", url: target.toString() });
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : "Metadata lookup failed" }, { status: 422 });
  }
}
