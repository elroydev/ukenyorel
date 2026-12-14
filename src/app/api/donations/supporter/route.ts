import { NextRequest } from "next/server";
import { updateSupporterInfo } from "@/lib/db";
import { notifySupporterSubmission } from "@/lib/connecteam";

// POST /api/donations/supporter
// Attaches supporter info (platform, username, discord, note) to an existing
// donation record, matched by the Stripe PaymentIntent ID.
//
// Body: {
//   paymentIntentId: string,
//   platform: "twitch" | "kick",
//   username: string,
//   discord: string,
//   note: string
// }

export async function POST(request: NextRequest) {
  let body: {
    paymentIntentId?: unknown;
    amount?: unknown;
    platform?: unknown;
    username?: unknown;
    discord?: unknown;
    note?: unknown;
  };

  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const paymentIntentId = String(body.paymentIntentId ?? "");
  const amount = Number(body.amount ?? 0);
  const platform = String(body.platform ?? "");
  const username = String(body.username ?? "").trim();
  const discord = String(body.discord ?? "").trim();
  const note = String(body.note ?? "").trim();

  if (!paymentIntentId) {
    return Response.json({ error: "Missing paymentIntentId" }, { status: 400 });
  }
  if (username.length < 2 || discord.length < 2) {
    return Response.json({ error: "Username and Discord must be at least 2 characters" }, { status: 400 });
  }

  try {
    await updateSupporterInfo(paymentIntentId, platform, username, discord, note);

    // Send notification to Connecteam (fire-and-forget, don't block on failure)
    notifySupporterSubmission({
      amount,
      platform,
      username,
      discord,
      note,
      transactionId: paymentIntentId,
    }).catch((err) => {
      console.error("Connecteam notification failed:", err);
    });

    return Response.json({ success: true });
  } catch (err) {
    console.error("Failed to save supporter info:", err);
    return Response.json({ error: "Could not save supporter info" }, { status: 500 });
  }
}
