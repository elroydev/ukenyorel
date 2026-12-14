import { getInitialTimerState } from "@/lib/timer-initial";
import { OBSStreamDurationClient } from "@/components/stream/OBSStreamDurationClient";

export const dynamic = "force-dynamic";

export default async function OBSStreamDurationPage() {
  const initialState = await getInitialTimerState("duration", "Stream live");
  return <OBSStreamDurationClient initialState={initialState} />;
}
