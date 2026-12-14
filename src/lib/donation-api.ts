"use client";

/** Fetch the live donation total from the server. */
export async function fetchTotalRaised(): Promise<{ raised: number; goal: number }> {
  const res = await fetch("/api/donations/total", { cache: "no-store" });
  if (!res.ok) {
    throw new Error("Could not fetch donation total");
  }
  return res.json();
}

/** Submit supporter info to be attached to a donation record. */
export async function submitSupporterInfo(data: {
  paymentIntentId: string;
  amount: number;
  platform: string;
  username: string;
  discord: string;
  note: string;
}): Promise<void> {
  const res = await fetch("/api/donations/supporter", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });

  if (!res.ok) {
    const { error } = await res.json().catch(() => ({ error: "Request failed" }));
    throw new Error(error ?? "Could not save supporter info");
  }
}
