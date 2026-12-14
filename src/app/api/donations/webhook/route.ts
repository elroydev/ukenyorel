import { NextRequest } from "next/server";
import { getStripe } from "@/lib/stripe";
import { insertDonation } from "@/lib/db";
import Stripe from "stripe";

// Stripe webhook receiver. Verifies the event signature using the raw body
// and STRIPE_WEBHOOK_SECRET, then persists successful donations to Supabase.
//
// Configure the webhook endpoint in the Stripe Dashboard:
//   URL: https://yourdomain.com/api/donations/webhook
//   Events: payment_intent.succeeded, payment_intent.payment_failed
//
// POST /api/donations/webhook  (called by Stripe, not your frontend)

export async function POST(request: NextRequest) {
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!webhookSecret) {
    console.error("STRIPE_WEBHOOK_SECRET is not set");
    return Response.json({ error: "Webhook not configured" }, { status: 500 });
  }

  const signature = request.headers.get("stripe-signature");
  if (!signature) {
    return Response.json({ error: "Missing stripe-signature header" }, { status: 400 });
  }

  const rawBody = await request.text();
  const stripe = getStripe();

  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(rawBody, signature, webhookSecret);
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.error("Webhook signature verification failed:", message);
    return Response.json({ error: `Invalid signature: ${message}` }, { status: 400 });
  }

  switch (event.type) {
    case "payment_intent.succeeded": {
      const intent = event.data.object as Stripe.PaymentIntent;
      console.log(`Donation succeeded: ${intent.id} — $${(intent.amount / 100).toFixed(2)} ${intent.currency}`);

      try {
        await insertDonation(intent.id, intent.amount, intent.currency);
        console.log(`Persisted donation ${intent.id} to Supabase`);
      } catch (err) {
        console.error("Failed to persist donation to database:", err);
        // Don't return an error — Stripe would retry the webhook, and the
        // payment already succeeded. The donation just won't be in the total
        // until manually reconciled. Log it so you can investigate.
      }
      break;
    }
    case "payment_intent.payment_failed": {
      const intent = event.data.object as Stripe.PaymentIntent;
      console.warn(
        `Donation failed: ${intent.id} — ${intent.last_payment_error?.message ?? "unknown"}`,
      );
      break;
    }
    default:
      console.log(`Unhandled Stripe event: ${event.type}`);
  }

  return Response.json({ received: true });
}
