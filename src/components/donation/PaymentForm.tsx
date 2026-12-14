"use client";

import { useEffect, useState } from "react";
import type { StripeLinkAuthenticationElementChangeEvent } from "@stripe/stripe-js";
import {
  Elements,
  CardNumberElement,
  CardExpiryElement,
  CardCvcElement,
  LinkAuthenticationElement,
  useStripe,
  useElements,
} from "@stripe/react-stripe-js";
import { getStripeClient, createPaymentIntent } from "@/lib/stripe-client";
import { DonationDetails } from "@/lib/donation";

interface Props {
  amount: number;
  onComplete: (details: DonationDetails) => void;
  onBack: () => void;
}

const inputOptions = {
  style: {
    base: {
      color: "#0d0905",
      fontFamily: "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace",
      fontSize: "15px",
      letterSpacing: "2px",
      "::placeholder": {
        color: "rgba(0, 0, 0, 0.3)",
      },
    },
    invalid: {
      color: "#0d0905",
    },
  },
  showIcon: false,
} as const;

export function PaymentForm({ amount, onComplete, onBack }: Props) {
  const [clientSecret, setClientSecret] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [retryKey, setRetryKey] = useState(0);

  useEffect(() => {
    let cancelled = false;

    let attempts = 0;
    const maxAttempts = 3;

    const attempt = () => {
      if (cancelled) return;
      attempts++;
      createPaymentIntent(amount)
        .then((secret) => {
          if (!cancelled) setClientSecret(secret);
        })
        .catch((err) => {
          if (cancelled) return;
          if (attempts < maxAttempts) {
            // Wait 1s before retrying, 2s for second retry
            setTimeout(attempt, attempts * 1000);
          } else {
            setError(err instanceof Error ? err.message : "Could not start payment");
          }
        });
    };

    attempt();

    return () => {
      cancelled = true;
    };
  }, [amount, retryKey]);

  if (error) {
    return (
      <div className="text-center">
        <p className="text-black">{error}</p>
        <div className="mt-4 flex justify-center gap-3">
          <button
            onClick={() => {
              setError(null);
              setRetryKey((k) => k + 1);
            }}
            className="rounded-full px-5 py-2.5 text-sm font-medium text-accent transition-colors hover:text-accent/80"
          >
            Try again
          </button>
          <button onClick={onBack} className="rounded-full px-5 py-2.5 text-sm font-medium text-muted transition-colors hover:text-foreground">
            Back
          </button>
        </div>
      </div>
    );
  }

  if (!clientSecret) {
    return (
      <div className="text-center text-muted">
        <div className="inline-block h-6 w-6 animate-spin rounded-full border-2 border-border border-t-accent" />
        <p className="mt-3 text-sm">Preparing secure payment…</p>
      </div>
    );
  }

  const stripePromise = getStripeClient();

  return (
    <Elements
      stripe={stripePromise}
      options={{
        clientSecret,
        appearance: {
          theme: "night",
          variables: {
            colorBackground: "transparent",
            colorText: "#0d0905",
            colorTextPlaceholder: "rgba(0, 0, 0, 0.3)",
            colorPrimary: "#23b3b9",
            colorDanger: "#0d0905",
            borderRadius: "8px",
            fontFamily: "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace",
          },
          rules: {
            ".Input": {
              backgroundColor: "transparent",
              border: "1px solid rgba(0, 0, 0, 0.1)",
              boxShadow: "none",
              padding: "10px 14px",
              color: "#0d0905",
            },
            ".Input--focus": {
              borderColor: "rgba(35, 179, 185, 0.5)",
              boxShadow: "none",
            },
            ".Label": {
              color: "rgba(0, 0, 0, 0.4)",
              fontSize: "0.75rem",
              marginBottom: "8px",
            },
          },
        },
      }}
    >
      <CheckoutForm amount={amount} clientSecret={clientSecret} onComplete={onComplete} onBack={onBack} />
    </Elements>
  );
}

function CheckoutForm({
  amount,
  clientSecret,
  onComplete,
  onBack,
}: {
  amount: number;
  clientSecret: string;
  onComplete: (details: DonationDetails) => void;
  onBack: () => void;
}) {
  const stripe = useStripe();
  const elements = useElements();
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [cardBrand, setCardBrand] = useState<"visa" | "mastercard" | null>(null);
  const [cardholderName, setCardholderName] = useState("");
  const [linkEmail, setLinkEmail] = useState("");

  const handleCardChange = (event: { brand?: string; empty: boolean }) => {
    if (event.brand === "visa") setCardBrand("visa");
    else if (event.brand === "mastercard") setCardBrand("mastercard");
    else if (event.empty) setCardBrand(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!stripe || !elements) return;

    setProcessing(true);
    setError(null);

    const cardNumberEl = elements.getElement(CardNumberElement);
    if (!cardNumberEl) {
      setError("Card element not found");
      setProcessing(false);
      return;
    }

    const billing_details: { name?: string; email?: string } = {};
    if (cardholderName) billing_details.name = cardholderName;
    if (linkEmail) billing_details.email = linkEmail;

    const { error: submitError, paymentIntent } = await stripe.confirmCardPayment(clientSecret, {
      payment_method: {
        card: cardNumberEl,
        billing_details,
      },
    });

    if (submitError) {
      setError(submitError.message ?? "Payment failed. Please try again.");
      setProcessing(false);
      return;
    }

    if (paymentIntent && paymentIntent.status === "succeeded") {
      onComplete({
        amount,
        currency: "USD",
        transactionId: paymentIntent.id,
        completedAt: new Date().toISOString(),
      });
    } else {
      setError("Payment did not complete. Please try again.");
      setProcessing(false);
    }
  };

  return (
    <form onSubmit={handleSubmit}>
      {/* Amount summary header */}
      <div className="flex items-center justify-between rounded-2xl bg-gradient-to-r from-surface/80 to-surface/40 px-5 py-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/15 text-lg">
            💜
          </div>
          <div>
            <div className="text-xs uppercase tracking-wide text-muted">Donating</div>
            <div className="text-xl font-bold font-display">${amount.toLocaleString()}</div>
          </div>
        </div>
        <button
          type="button"
          onClick={onBack}
          className="text-xs text-accent hover:text-accent/80 transition-colors"
        >
          Change amount
        </button>
      </div>

      {/* Payment card — sleek card mockup with real Stripe inputs */}
      <div className="mt-6">
        <div className="payment-card">
          <div className="payment-card-highlight" />

          {/* Card brand logo — dynamic based on detected brand */}
          <div className="absolute top-5 left-6 z-10 h-6 flex items-center">
            {cardBrand === "visa" ? (
              <span className="text-xs font-bold tracking-wider text-white/80 italic" style={{ fontFamily: "sans-serif" }}>
                VISA
              </span>
            ) : cardBrand === "mastercard" ? (
              <div className="flex items-center -space-x-2">
                <div className="w-5 h-5 rounded-full bg-red-500/90" />
                <div className="w-5 h-5 rounded-full bg-amber-400/90" />
              </div>
            ) : (
              <div className="w-8 h-5 rounded bg-white/10" />
            )}
          </div>

          {/* Card content */}
          <div className="payment-card-body px-6 py-4 pt-12 flex flex-col gap-3.5">
            {/* Card number — full width */}
            <div>
              <div className="text-[10px] uppercase tracking-widest text-white/30 mb-1.5">Card Number</div>
              <div className="h-7">
                <CardNumberElement
                  options={{ ...inputOptions, placeholder: "4114 5458 2111 2877" }}
                  onChange={handleCardChange}
                  onReady={(el) => el.focus()}
                />
              </div>
            </div>

            {/* Cardholder + Expiry + CVC — share a row */}
            <div className="grid grid-cols-[1fr_auto_auto] gap-5 items-end">
              <div>
                <div className="text-[10px] uppercase tracking-widest text-white/30 mb-1.5">Cardholder</div>
                <input
                  type="text"
                  value={cardholderName}
                  onChange={(e) => setCardholderName(e.target.value)}
                  placeholder="YOUR NAME"
                  className="w-full h-7 bg-transparent border-none outline-none text-sm tracking-wide text-white font-mono placeholder:text-white/25"
                />
              </div>
              <div className="w-20">
                <div className="text-[10px] uppercase tracking-widest text-white/30 mb-1.5">Expires</div>
                <div className="h-7">
                  <CardExpiryElement options={inputOptions} onChange={handleCardChange} />
                </div>
              </div>
              <div className="w-16">
                <div className="text-[10px] uppercase tracking-widest text-white/30 mb-1.5">CVC</div>
                <div className="h-7">
                  <CardCvcElement options={inputOptions} onChange={handleCardChange} />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Pay button — pill, positioned below card */}
      <div className="mt-5 flex justify-end">
        <button
          type="submit"
          disabled={processing || !stripe}
          className="px-8 py-2.5 rounded-full border border-white/15 text-white text-xs uppercase tracking-widest font-mono hover:border-white/30 hover:bg-white/5 transition-all disabled:opacity-40"
        >
          {processing ? "Processing…" : "Pay"}
        </button>
      </div>

      {/* Divider */}
      <div className="mt-6 mb-5 flex items-center gap-3">
        <div className="h-px flex-1 bg-black/10" />
        <span className="text-[10px] uppercase tracking-widest text-muted">or autofill with Link</span>
        <div className="h-px flex-1 bg-black/10" />
      </div>

      {/* Link authentication — separate container for Stripe Link */}
      <div>
        <LinkAuthenticationElement
          onChange={(e: StripeLinkAuthenticationElementChangeEvent) => setLinkEmail(e.value.email)}
        />
      </div>

      {error && (
        <div className="mt-4 rounded-xl bg-black/5 px-4 py-3 text-sm text-black">
          {error}
        </div>
      )}

      <div className="mt-6 flex gap-3">
        <button
          type="button"
          onClick={onBack}
          disabled={processing}
          className="rounded-full px-5 py-3.5 font-medium text-muted transition-colors hover:text-foreground disabled:opacity-50"
        >
          Back
        </button>
      </div>

      <p className="mt-4 flex items-center justify-center gap-1.5 text-center text-xs text-muted">
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
          <path d="M7 11V7a5 5 0 0 1 10 0v4" />
        </svg>
        Secured by Stripe · 256-bit encryption
      </p>
    </form>
  );
}
