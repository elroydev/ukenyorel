import { getTotalRaised } from "@/lib/db";
import { GOAL_AMOUNT } from "@/lib/donation";

// GET /api/donations/total
// Returns the live total raised and the goal amount.
// The frontend calls this on page load so the progress bar is accurate
// across all devices and sessions.

export async function GET() {
  try {
    const raised = await getTotalRaised();
    return Response.json({
      raised: Math.round(raised * 100) / 100, // round to cents
      goal: GOAL_AMOUNT,
    });
  } catch (err) {
    console.error("Failed to fetch donation total:", err);
    // Fail gracefully — return 0 so the UI still works
    return Response.json({
      raised: 0,
      goal: GOAL_AMOUNT,
      error: "Could not fetch live total",
    }, { status: 200 });
  }
}
