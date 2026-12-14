import { getInitialTimerState } from "@/lib/timer-initial";
import { StreamTimerClient } from "@/components/stream/StreamTimerClient";

export const dynamic = "force-dynamic";

export default async function StreamDurationPage() {
  const initialState = await getInitialTimerState("duration", "Stream live");
  return (
    <StreamTimerClient
      initialState={initialState}
      type="duration"
      defaultMessage="Stream live"
      finishedText="Ending..."
      headerLabel="Stream Duration"
      waitingText="Waiting for Mission Control..."
      waitingSubtext="A duration timer will appear here when one is pushed."
    />
  );
}
