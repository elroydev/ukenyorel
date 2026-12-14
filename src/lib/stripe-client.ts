"use client";

import { loadStripe, Stripe } from "@stripe/stripe-js";

// Lazily load Stripe.js with the publishable key. Cached so we only inject
// the script once per session.
let stripePromise: Promise<Stripe | null> | null = null;

export function getStripeClient(): Promise<Stripe | null> {
  if (!stripePromise) {
    const publishableKey = process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY;
    if (!publishableKey) {
      console.error("NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY is not set");
      return Promise.resolve(null);
    }
    stripePromise = loadStripe(publishableKey);
  }
  return stripePromise;
}

/** Create a PaymentIntent by calling the server route. Returns the client secret. */
export async function createPaymentIntent(amount: number): Promise<string> {
  const res = await fetch("/api/donations/create-intent", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ amount }),
  });

  if (!res.ok) {
    const { error } = await res.json().catch(() => ({ error: "Request failed" }));
    throw new Error(error ?? "Could not initiate payment");
  }

  const { clientSecret } = (await res.json()) as { clientSecret: string };
  return clientSecret;
}
