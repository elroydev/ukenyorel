import { getInitialTimerState } from "@/lib/timer-initial";
import { StreamTimerClient } from "@/components/stream/StreamTimerClient";

export const dynamic = "force-dynamic";

export default async function StreamStartPage() {
  const initialState = await getInitialTimerState("countdown", "Stream starting soon");
  return (
    <StreamTimerClient
      initialState={initialState}
      type="countdown"
      defaultMessage="Stream starting soon"
      finishedText="Starting..."
      headerLabel="Stream Start"
      waitingText="Waiting for Mission Control..."
      waitingSubtext="A countdown will appear here when one is pushed."
    />
  );
}
