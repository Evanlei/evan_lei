"use client";

import { useEffect, useRef } from "react";
import { startPond } from "@/lib/pond";

/** The animated koi pond behind the whole page. */
export default function Pond() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => (ref.current ? startPond(ref.current) : undefined), []);
  return (
    <div ref={ref} className="pond" aria-hidden="true">
      <canvas className="pond-water" />
      <canvas className="pond-shadow" />
      <canvas className="pond-life" />
    </div>
  );
}
