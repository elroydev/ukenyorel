import type { Metadata } from "next";
import { ShowBuilder } from "@/components/showbuilder/ShowBuilder";

export const metadata: Metadata = { title: "Showbuilder" };

export default function ShowbuilderPage() {
  return <ShowBuilder />;
}
