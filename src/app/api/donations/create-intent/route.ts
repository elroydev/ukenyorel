import { NextRequest } from "next/server";
import { getStripe, toCents, STRIPE_CURRENCY } from "@/lib/stripe";

// Create a PaymentIntent for a donation. The client uses the returned
// client_secret to mount Stripe's Payment Element and confirm the payment.
//
// POST /api/donations/create-intent
// Body: { amount: number }   // amount in USD dollars (1–10000)
// Returns: { clientSecret: string, id: string }

const MIN_AMOUNT = 1;
const MAX_AMOUNT = 10000;

export async function POST(request: NextRequest) {
  let body: { amount?: unknown };

  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const amount = Number(body.amount);

  if (!Number.isFinite(amount) || amount < MIN_AMOUNT || amount > MAX_AMOUNT) {
    return Response.json(
      { error: `Amount must be between $${MIN_AMOUNT} and $${MAX_AMOUNT}` },
      { status: 400 },
    );
  }

  const stripe = getStripe();

  try {
    const paymentIntent = await stripe.paymentIntents.create({
      amount: toCents(amount),
      currency: STRIPE_CURRENCY,
      // Donations are automatic capture — the funds settle immediately.
      automatic_payment_methods: { enabled: true },
      metadata: {
        purpose: "donation",
        source: "stream-support",
      },
    });

    return Response.json({
      clientSecret: paymentIntent.client_secret,
      id: paymentIntent.id,
    });
  } catch (err) {
    console.error("Failed to create PaymentIntent:", err);
    return Response.json(
      { error: "Could not initiate payment. Please try again." },
      { status: 500 },
    );
  }
}
