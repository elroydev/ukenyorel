"use client";

import { useState, useEffect } from "react";

export function AnimatedDots() {
  const [count, setCount] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setCount((c) => (c + 1) % 4);
    }, 800);
    return () => clearInterval(interval);
  }, []);

  return <span className="inline-block w-[1.5em] text-left">{"".padStart(count, ".")}</span>;
}
