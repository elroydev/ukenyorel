import type { Metadata } from "next";
import { MusicRoulette } from "@/components/music/MusicRoulette";

export const metadata: Metadata = { title: "Music Roulette" };

export default function RoulettePage() {
  return <MusicRoulette />;
}
