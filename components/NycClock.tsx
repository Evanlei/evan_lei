"use client";

import { useEffect, useState } from "react";
import { currentSky, nycTime } from "@/lib/sky";

/** Local time in New York; also tags <html> with the time of day so text can adjust at night. */
export default function NycClock() {
  const [time, setTime] = useState<string | null>(null);
  useEffect(() => {
    const tick = () => {
      setTime(nycTime());
      document.documentElement.dataset.sky = currentSky();
    };
    tick();
    const id = window.setInterval(tick, 30000);
    return () => window.clearInterval(id);
  }, []);
  if (!time) return null;
  return <p className="clock">it&apos;s {time} in new york. the light on this pond follows my clock.</p>;
}
