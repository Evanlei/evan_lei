// Small math helpers shared by the pond scene.

export const TAU = Math.PI * 2;

/** Deterministic 0..1 value for any number. */
export function hash(n: number): number {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
}

/** Smooth 1D value noise, 0..1. */
export function noise1(x: number): number {
  const i = Math.floor(x);
  const f = x - i;
  const u = f * f * (3 - 2 * f);
  return hash(i) * (1 - u) + hash(i + 1) * u;
}

/** Layered noise with more natural, uneven detail, 0..1. */
export function fbm(x: number): number {
  return noise1(x) * 0.6 + noise1(x * 2.3 + 7.1) * 0.28 + noise1(x * 5.3 + 13.7) * 0.12;
}

/** Seeded random generator (Park-Miller), so the pond looks the same on every visit. */
export function seeded(seed: number): (a?: number, b?: number) => number {
  let s = Math.max(1, Math.floor(seed)) % 2147483647;
  return (a = 0, b = 1) => {
    s = (s * 16807) % 2147483647;
    return a + ((s - 1) / 2147483646) * (b - a);
  };
}

export const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
export const easeOut = (t: number) => 1 - (1 - t) ** 3;
export const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
export const smoothstep = (a: number, b: number, x: number) => {
  const t = clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};

