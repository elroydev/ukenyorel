"use client";

import { AnimatedDots } from "@/components/stream/AnimatedDots";

export default function BRBPage() {
  return (
    <main className="relative z-10 flex min-h-screen flex-col items-center justify-center px-5">
      <div className="animate-fade-in-up flex flex-col items-center">
        <h1 className="text-4xl sm:text-6xl font-bold tracking-tight">
          Will be back shortly<AnimatedDots />
        </h1>
        <img
          src="/thumb.gif"
          alt="Will be back shortly"
          className="mt-8 w-1/4 max-w-full rounded-2xl mix-blend-screen"
        />
      </div>
    </main>
  );
}
