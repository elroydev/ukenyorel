// Connecteam Chat API integration.
// Sends supporter form submissions as private messages to the user
// tagged with the configured recipient via the Connecteam Chat API.
//
// Requires env vars (all server-side only, never exposed to the client):
//   CONNECT_TEAM_ID           — OAuth Client ID
//   CONNECT_TEAM_SECRET       — OAuth Client Secret
//   CONNECT_TEAM_PUBLISHER_ID      — Custom publisher ID for sending messages
//   CONNECT_TEAM_MUSIC_PUBLISHER_ID — Custom publisher ID for song recommendations
//   CONNECT_TEAM_USER_ID      — Connecteam user ID to send messages to
//
// Uses OAuth 2.0 Client Credentials flow. Tokens are cached in-memory
// for 23 hours (they expire after 24h).

const CONNECTEAM_BASE = "https://api.connecteam.com";
const TOKEN_TTL_MS = 23 * 60 * 60 * 1000; // 23 hours

let cachedToken: { token: string; expiresAt: number } | null = null;

/** Get a valid OAuth access token, refreshing if needed. */
async function getToken(): Promise<string> {
  if (cachedToken && Date.now() < cachedToken.expiresAt) {
    return cachedToken.token;
  }

  const clientId = process.env.CONNECT_TEAM_ID;
  const clientSecret = process.env.CONNECT_TEAM_SECRET;
  if (!clientId || !clientSecret) {
    throw new Error("CONNECT_TEAM_ID and CONNECT_TEAM_SECRET must be set");
  }

  // Basic auth: Client ID as username, Client Secret as password
  const basicAuth = Buffer.from(`${clientId}:${clientSecret}`).toString("base64");

  const res = await fetch(`${CONNECTEAM_BASE}/oauth/v1/token`, {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
      Authorization: `Basic ${basicAuth}`,
    },
    body: "grant_type=client_credentials",
  });

  if (!res.ok) {
    const body = await res.text();
    throw new Error(`Connecteam token request failed: ${res.status} ${body}`);
  }

  const data = await res.json() as { access_token: string; expires_in: number };
  cachedToken = {
    token: data.access_token,
    expiresAt: Date.now() + TOKEN_TTL_MS,
  };
  return cachedToken.token;
}

/** Send a private message to a user via the Connecteam Chat API. */
async function sendPrivateMessage(userId: number, senderId: number, text: string): Promise<void> {
  const token = await getToken();
  const res = await fetch(`${CONNECTEAM_BASE}/chat/v1/conversations/privateMessage/${userId}`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ senderId, text }),
  });

  if (!res.ok) {
    const body = await res.text();
    throw new Error(`Connecteam message send failed: ${res.status} ${body}`);
  }
}

/** Send a supporter form submission to the configured recipient user.
 *  Returns silently if Connecteam is not configured — the donation
 *  flow should not break if messaging fails. */
export async function notifySupporterSubmission(data: {
  amount: number;
  platform: string;
  username: string;
  discord: string;
  note: string;
  transactionId: string;
}): Promise<void> {
  const clientId = process.env.CONNECT_TEAM_ID;
  const clientSecret = process.env.CONNECT_TEAM_SECRET;
  const publisherId = process.env.CONNECT_TEAM_PUBLISHER_ID;
  const userId = process.env.CONNECT_TEAM_USER_ID;
  if (!clientId || !clientSecret || !publisherId || !userId) return;

  try {

    const message = [
      `New supporter donation!`,
      ``,
      `Amount: $${data.amount}`,
      `Platform: ${data.platform}`,
      `Username: ${data.username}`,
      `Discord: ${data.discord}`,
      data.note ? `Note: ${data.note}` : `Note: (none)`,
      ``,
      `Transaction: ${data.transactionId}`,
    ].join("\n");

    await sendPrivateMessage(Number(userId), Number(publisherId), message);
    console.log(`Connecteam: sent supporter notification to user ${userId}`);
  } catch (err) {
    console.error("Connecteam notification failed:", err);
    // Don't throw — the supporter form should still complete
  }
}

/** Send a song recommendation submission to the configured recipient user.
 *  Uses CONNECT_TEAM_MUSIC_PUBLISHER_ID as the sender so song recs
 *  appear from a separate custom publisher in Connecteam.
 *  Returns silently if Connecteam is not configured. */
export async function notifySongSubmission(data: {
  platform: string;
  username: string;
  song: string;
  link: string;
}): Promise<void> {
  const clientId = process.env.CONNECT_TEAM_ID;
  const clientSecret = process.env.CONNECT_TEAM_SECRET;
  const publisherId = process.env.CONNECT_TEAM_MUSIC_PUBLISHER_ID;
  const userId = process.env.CONNECT_TEAM_USER_ID;
  if (!clientId || !clientSecret || !publisherId || !userId) return;

  try {
    const message = [
      `New song recommendation!`,
      ``,
      `Platform: ${data.platform}`,
      `Username: ${data.username}`,
      `Song: ${data.song}`,
      data.link ? `Link: ${data.link}` : `Link: (none)`,
    ].join("\n");

    await sendPrivateMessage(Number(userId), Number(publisherId), message);
    console.log(`Connecteam: sent song recommendation to user ${userId}`);
  } catch (err) {
    console.error("Connecteam song notification failed:", err);
    // Don't throw — the form should still complete
  }
}
