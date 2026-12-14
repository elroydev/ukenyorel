import { Redis } from "@upstash/redis";

export const dynamic = "force-dynamic";
export const revalidate = 0;
export const fetchCache = "force-no-store";

interface NowPlaying {
  title: string;
  artist: string;
  playing: boolean;
  updatedAt: string;
}

async function getNowPlaying(): Promise<NowPlaying | null> {
  try {
    const redis = process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN
      ? new Redis({ url: process.env.UPSTASH_REDIS_REST_URL, token: process.env.UPSTASH_REDIS_REST_TOKEN })
      : null;
    
    if (!redis) return null;
    
    const value = await redis.get<NowPlaying | string>("music:now-playing");
    if (!value) return null;
    
    return typeof value === "string" ? JSON.parse(value) : value;
  } catch {
    return null;
  }
}

export default async function OBSMusicPlayerPage() {
  const nowPlaying = await getNowPlaying();
  const hasTrack = nowPlaying?.title && nowPlaying.title.trim();

  return (
    <>
      <main className="flex min-h-screen w-full items-center justify-center p-8">
        <div className="obs-music-container">
          <div className={`obs-music-status ${nowPlaying?.playing ? "playing" : "paused"}`}>
            <div className="obs-music-indicator">
              {nowPlaying?.playing && <div className="obs-music-pulse" />}
            </div>
          </div>

          <div className="obs-music-content">
            {hasTrack ? (
              <>
                <div className="obs-music-line"><div className={`obs-music-title ${nowPlaying.title.length > 28 ? "obs-music-marquee-active" : ""}`}>{nowPlaying.title}</div></div>
                {nowPlaying.artist && <div className="obs-music-line"><div className={`obs-music-artist ${nowPlaying.artist.length > 28 ? "obs-music-marquee-active" : ""}`}>{nowPlaying.artist}</div></div>}
              </>
            ) : (
              <div className="obs-music-idle">No track playing</div>
            )}
          </div>
        </div>
      </main>
      <ClientPolling />
    </>
  );
}

function ClientPolling() {
  return (
    <script dangerouslySetInnerHTML={{__html: `
      (function() {
        let lastDisplayed = '';
        let initialized = false;
        let lastPollTime = 0;
        
        async function poll() {
          try {
            const timestamp = Date.now();
            const response = await fetch('/api/music-now-playing?t=' + timestamp, {
              cache: 'no-store',
              headers: {
                'Cache-Control': 'no-cache, no-store, must-revalidate',
                'Pragma': 'no-cache',
                'Expires': '0'
              }
            });
            const data = await response.json();
            const current = data.nowPlaying;
            if (!current) return;
            
            const currentKey = current.title + '|' + current.artist + '|' + current.playing;
            if (!initialized) {
              lastDisplayed = currentKey;
              initialized = true;
              return;
            }
            if (currentKey !== lastDisplayed) {
              lastDisplayed = currentKey;
              location.replace('/obs/music-player?obs_cache=' + Date.now());
            }
            lastPollTime = Date.now();
          } catch (e) {
            // Silent fail
          }
        }
        
        // Poll every 500ms
        setInterval(poll, 500);
      })();
    `}} />
  );
}
