// Time of day in New York, which sets the light on the pond.
// Add ?sky=dawn|day|dusk|night to the URL to preview a phase.

export type Sky = "dawn" | "day" | "dusk" | "night";

const SKIES: Sky[] = ["dawn", "day", "dusk", "night"];

export function nycHour(now = new Date()): number {
  return +new Intl.DateTimeFormat("en-US", { timeZone: "America/New_York", hour: "numeric", hourCycle: "h23" }).format(now);
}

export function nycTime(now = new Date()): string {
  return new Intl.DateTimeFormat("en-US", { timeZone: "America/New_York", hour: "numeric", minute: "2-digit" })
    .format(now)
    .toLowerCase();
}

export function currentSky(now = new Date()): Sky {
  if (typeof window !== "undefined") {
    const forced = new URLSearchParams(window.location.search).get("sky");
    if (forced && (SKIES as string[]).includes(forced)) return forced as Sky;
  }
  const h = nycHour(now);
  return h < 5 || h >= 20 ? "night" : h < 8 ? "dawn" : h < 17 ? "day" : "dusk";
}
