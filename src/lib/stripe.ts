import Stripe from "stripe";

// Server-only Stripe client. Lazily instantiated so the env var is read at
// request time (not build time) — important for dev where .env.local may be
// edited between requests.
let stripeInstance: Stripe | null = null;

export function getStripe(): Stripe {
  if (stripeInstance) return stripeInstance;

  const secretKey = process.env.STRIPE_SECRET_KEY;
  if (!secretKey) {
    throw new Error("STRIPE_SECRET_KEY is not set. Add it to .env.local");
  }

  stripeInstance = new Stripe(secretKey, {
    // Pin to the API version matching the installed stripe package (v22.6.0).
    apiVersion: "2026-08-26.dahlia",
  });
  return stripeInstance;
}

export const STRIPE_CURRENCY = "usd";

/** Convert a USD dollar amount to the integer cents Stripe expects. */
export function toCents(dollars: number): number {
  return Math.round(dollars * 100);
}
