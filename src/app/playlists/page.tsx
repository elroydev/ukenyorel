import type { Metadata } from "next";
import { PlaylistStudio } from "@/components/music/PlaylistStudio";

export const metadata: Metadata = { title: "Playlist Studio" };

export default function PlaylistsPage() {
  return <PlaylistStudio />;
}
