import { getTotalRaised } from "@/lib/db";
import { GOAL_AMOUNT } from "@/lib/donation";
import { GoalProgressWidget } from "@/components/donation/GoalProgressWidget";

// Force dynamic rendering so the server fetches the live total on every request
// instead of caching a stale value. OBS browser sources reload the page to refresh.
export const dynamic = "force-dynamic";

export default async function OBSGoalPage() {
  let raised = 0;
  try {
    raised = await getTotalRaised();
  } catch {
    // Fail gracefully — widget will still poll for updates client-side
  }

  return (
    <GoalProgressWidget
      initialRaised={Math.round(raised * 100) / 100}
      goal={GOAL_AMOUNT}
    />
  );
}
