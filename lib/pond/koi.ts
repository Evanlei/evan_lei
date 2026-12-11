// Koi: each fish is a bending spine. Once the painted koi have loaded, the
// picture is cut into strips along its length and each strip follows the spine,
// so the painted fish bends as it swims. Until then a body is drawn around the
// spine in code. They wander, get curious about the cursor, and race for food.

import { TAU, clamp, seeded } from "./util";

type Spot = { u: number; v: number; r: number; col: string };
export type Koi = {
  x: number; y: number;        // head position in pond coordinates (CSS px)
  a: number;                   // heading
  turn: number;
  len: number;
  speed: number;
  phase: number;               // tail beat
  homeX: number; homeY: number; // where it likes to hang around
  wander: number;
  base: string; fin: string;
  spots: Spot[];
  boost: number;               // seconds of fast swimming left (startled or chasing food)
  sprite: number;              // which painted koi to draw
};

const VARIETIES = [
  { base: "#f7f1e6", spots: ["#e2551f", "#ec6a2b"], ink: 0 },   // kohaku: white and red
  { base: "#f4efe5", spots: ["#dd4b1c", "#1f1e22"], ink: 1 },   // sanke: white, red, black
  { base: "#f2a23a", spots: ["#f8c25a"], ink: 0 },              // orange
  { base: "#2a2a2f", spots: ["#efe8da", "#e2601f"], ink: 0 },   // showa: black, white, red
  { base: "#f2d37c", spots: ["#fff3c8"], ink: 0 },              // gold
  { base: "#f6f2ea", spots: ["#e65a24"], ink: 0 },              // tancho-ish
  { base: "#e9eef2", spots: ["#9fb3c4", "#e2601f"], ink: 0 },   // pale blue-grey
];

export function makeKoi(W: number, worldH: number): Koi[] {
  const rnd = seeded(20251210);
  const count = clamp(Math.round((W * worldH) / 190000), 6, 34);
  const out: Koi[] = [];
  for (let i = 0; i < count; i++) {
    const v = VARIETIES[i % VARIETIES.length];
    const len = rnd(95, 160) * (W < 700 ? 0.75 : 1);
    const spots: Spot[] = [];
    const n = Math.floor(rnd(3, 6));
    for (let k = 0; k < n; k++) spots.push({ u: rnd(0.05, 0.75), v: rnd(-0.6, 0.6), r: rnd(0.12, 0.28), col: v.spots[k % v.spots.length] });
    if (v.ink) for (let k = 0; k < 4; k++) spots.push({ u: rnd(0.15, 0.8), v: rnd(-0.7, 0.7), r: rnd(0.05, 0.1), col: "#1d1d22" });
    const homeX = rnd(0.3, 0.7) * W;
    const homeY = ((i + rnd(0, 1)) / count) * worldH;
    out.push({
      x: homeX, y: homeY, a: rnd(0, TAU), turn: 0, len, speed: rnd(0.7, 1.05), phase: rnd(0, TAU),
      homeX, homeY, wander: rnd(0, 100),
      base: v.base, fin: v.base === "#2a2a2f" ? "rgba(235,230,220,.5)" : "rgba(255,248,236,.5)",
      spots, boost: 0, sprite: i,
    });
  }
  return out;
}

export type Food = { x: number; y: number; age: number };

/** How much of the width the banks take up on each side of the painted pond. */
export const BANK = 0.2;

export function updateKoi(
  fish: Koi[], dt: number, t: number, W: number, view: { top: number; h: number },
  cursor: { x: number; y: number } | null, food: Food[],
) {
  for (const k of fish) {
    // fish far from the screen just drift slowly; no need to steer them carefully
    const near = k.y > view.top - 400 && k.y < view.top + view.h + 400;
    k.boost = Math.max(0, k.boost - dt);

    // default: wander around home
    let tx = k.homeX + Math.cos(t * 0.11 + k.wander) * W * 0.22;
    let ty = k.homeY + Math.sin(t * 0.09 + k.wander * 1.3) * 260;
    let chasing = false;

    if (near) {
      // food beats everything
      let best = 380 * 380;
      for (const f of food) {
        const d = (f.x - k.x) ** 2 + (f.y - k.y) ** 2;
        if (d < best) { best = d; tx = f.x; ty = f.y; chasing = true; }
      }
      // otherwise come and look at the cursor
      if (!chasing && cursor) {
        const d = Math.hypot(cursor.x - k.x, cursor.y - k.y);
        if (d < 280) { tx = cursor.x; ty = cursor.y; }
      }
    }

    tx = clamp(tx, W * BANK + 30, W * (1 - BANK) - 30); // keep off the banks
    const want = Math.atan2(ty - k.y, tx - k.x);
    let d = want - k.a;
    while (d > Math.PI) d -= TAU;
    while (d < -Math.PI) d += TAU;
    const agile = chasing || k.boost > 0 ? 2.2 : 1;
    k.turn += (clamp(d, -1, 1) * 0.7 - k.turn) * dt * 2 * agile;
    k.a += k.turn * dt * 1.5 * agile;
    const distToTarget = Math.hypot(tx - k.x, ty - k.y);
    const slow = !chasing && cursor && distToTarget < 110 ? 0.35 : 1;
    const v = k.speed * 34 * slow * (chasing ? 2.4 : 1) * (k.boost > 0 ? 3 : 1);
    k.x += Math.cos(k.a) * v * dt;
    k.y += Math.sin(k.a) * v * dt;
    k.x = clamp(k.x, -40, W + 40);
    k.phase += dt * (4 + v * 0.09);
  }
}

/** Startle the fish near a point (a fast scroll or a splash). */
export function startle(fish: Koi[], x: number, y: number, r: number) {
  for (const k of fish) {
    const d = Math.hypot(k.x - x, k.y - y);
    if (d < r) {
      k.boost = 1.2;
      k.a = Math.atan2(k.y - y, k.x - x);
    }
  }
}

// ---------- drawing ----------

type P = { x: number; y: number; nx: number; ny: number; s: number };
const N = 12;
const width = (s: number) => Math.pow(Math.sin(Math.PI * Math.min(1, s * 0.92 + 0.06)), 0.75) * (1 - s * 0.55);

function spine(k: Koi, ox: number, oy: number, L = k.len): P[] {
  const pts: P[] = [];
  const dx = Math.cos(k.a), dy = Math.sin(k.a), nx = -dy, ny = dx;
  for (let i = 0; i <= N; i++) {
    const s = i / N;
    const wig = Math.sin(k.phase - s * 4.2) * L * 0.09 * s ** 1.6 + k.turn * s * s * L * 0.35;
    pts.push({ x: k.x - ox - dx * s * L + nx * wig, y: k.y - oy - dy * s * L + ny * wig, nx: 0, ny: 0, s });
  }
  for (let i = 0; i <= N; i++) {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(N, i + 1)];
    const tx = a.x - b.x, ty = a.y - b.y, l = Math.hypot(tx, ty) || 1;
    pts[i].nx = -ty / l;
    pts[i].ny = tx / l;
  }
  return pts;
}

function outline(c: CanvasRenderingContext2D, pts: P[], L: number) {
  const w = L * 0.14;
  c.beginPath();
  for (let i = 0; i <= N; i++) {
    const p = pts[i], q = width(p.s) * w;
    if (i) c.lineTo(p.x + p.nx * q, p.y + p.ny * q);
    else c.moveTo(p.x + p.nx * q, p.y + p.ny * q);
  }
  for (let i = N; i >= 0; i--) {
    const p = pts[i], q = width(p.s) * w;
    c.lineTo(p.x - p.nx * q, p.y - p.ny * q);
  }
  c.closePath();
}

function at(pts: P[], u: number, v: number, L: number) {
  const f = u * N, i = Math.min(N - 1, Math.floor(f)), r = f - i, a = pts[i], b = pts[i + 1];
  const w = width(u) * L * 0.14 * v;
  return { x: a.x + (b.x - a.x) * r + a.nx * w, y: a.y + (b.y - a.y) * r + a.ny * w };
}

/** A flat silhouette for the shadow layer (blurred by CSS, not per frame). */
export function drawKoiShadow(c: CanvasRenderingContext2D, k: Koi, ox: number, oy: number) {
  outline(c, spine(k, ox, oy), k.len * 1.05);
  c.fill();
}

export function drawKoi(c: CanvasRenderingContext2D, k: Koi, ox: number, oy: number) {
  const pts = spine(k, ox, oy), L = k.len;
  const head = Math.atan2(pts[0].y - pts[3].y, pts[0].x - pts[3].x);

  // fins first, so the body sits over their roots
  c.fillStyle = k.fin;
  const pf = at(pts, 0.24, 0, L), sw = Math.sin(k.phase * 0.7) * 0.3;
  for (const d of [-1, 1]) {
    c.save();
    c.translate(pf.x, pf.y);
    c.rotate(head + Math.PI / 2 + d * (1.1 + sw * d));
    c.beginPath();
    c.ellipse(0, L * 0.13, L * 0.06, L * 0.14, 0, 0, TAU);
    c.fill();
    c.restore();
  }
  const tail = pts[N], tb = pts[N - 1], ta = Math.atan2(tail.y - tb.y, tail.x - tb.x), flick = Math.sin(k.phase) * L * 0.03;
  c.save();
  c.translate(tail.x, tail.y);
  c.rotate(ta);
  c.beginPath();
  c.moveTo(-L * 0.04, 0);
  c.quadraticCurveTo(L * 0.16, -L * 0.2, L * 0.25, -L * 0.14 + flick);
  c.quadraticCurveTo(L * 0.12, 0, L * 0.25, L * 0.14 + flick);
  c.quadraticCurveTo(L * 0.16, L * 0.2, -L * 0.04, 0);
  c.fill();
  c.restore();

  // body and markings
  c.save();
  outline(c, pts, L);
  c.fillStyle = k.base;
  c.fill();
  c.clip();
  for (const s of k.spots) {
    const q = at(pts, s.u, s.v, L);
    c.fillStyle = s.col;
    c.beginPath();
    c.ellipse(q.x, q.y, s.r * L * 0.55, s.r * L * 0.32, head, 0, TAU);
    c.fill();
  }
  // rounded look: darker flanks, a soft light line down the back
  c.lineJoin = "round";
  c.strokeStyle = "rgba(20,30,35,.2)";
  c.lineWidth = L * 0.07;
  outline(c, pts, L);
  c.stroke();
  c.beginPath();
  for (let i = 0; i <= 9; i++) (i ? c.lineTo : c.moveTo).call(c, pts[i].x, pts[i].y);
  c.strokeStyle = "rgba(255,255,255,.16)";
  c.lineWidth = L * 0.08;
  c.stroke();
  c.strokeStyle = "rgba(255,255,255,.22)";
  c.lineWidth = L * 0.035;
  c.stroke();
  c.restore();

  // eyes
  c.fillStyle = "#111";
  for (const d of [-1, 1]) {
    const e = at(pts, 0.07, d * 0.55, L);
    c.beginPath();
    c.arc(e.x, e.y, L * 0.016, 0, TAU);
    c.fill();
  }
}

// ---------- painted koi ----------

/** A painted koi (head pointing right) and a flat dark copy for its shadow. */
export type KoiSprite = { img: HTMLImageElement; shadow: HTMLCanvasElement };

export function makeKoiSprite(img: HTMLImageElement): KoiSprite {
  const shadow = document.createElement("canvas");
  shadow.width = img.width;
  shadow.height = img.height;
  const c = shadow.getContext("2d")!;
  c.drawImage(img, 0, 0);
  c.globalCompositeOperation = "source-in";
  c.fillStyle = "#032a2e";
  c.fillRect(0, 0, shadow.width, shadow.height);
  return { img, shadow };
}

/** The painted fish is longer than the code-drawn body, since it includes the tail fin. */
const SPRITE_LEN = 1.2;

/**
 * Draw a painted koi bent along its spine: one strip of the picture per spine
 * segment, each rotated to that segment. `scale` is the canvas's pixels per CSS
 * pixel; the transform is left at that scale afterwards.
 */
export function drawKoiSprite(
  c: CanvasRenderingContext2D, k: Koi, spr: KoiSprite, ox: number, oy: number, scale: number, asShadow = false,
) {
  const img = asShadow ? spr.shadow : spr.img;
  const L = k.len * SPRITE_LEN;
  const pts = spine(k, ox, oy, L);
  const sw = img.width / N, sh = img.height;
  const dh = (sh * L) / img.width;
  for (let i = 0; i < N; i++) {
    const a = pts[i], b = pts[i + 1];
    const ang = Math.atan2(a.y - b.y, a.x - b.x);
    const seg = Math.hypot(a.x - b.x, a.y - b.y);
    const cos = Math.cos(ang) * scale, sin = Math.sin(ang) * scale;
    c.setTransform(cos, sin, -sin, cos, ((a.x + b.x) / 2) * scale, ((a.y + b.y) / 2) * scale);
    // strip i runs from the head side (right of the picture) towards the tail;
    // a little overlap hides the seams between strips
    c.drawImage(img, img.width - (i + 1) * sw, 0, sw, sh, -seg / 2 - 0.6, -dh / 2, seg + 1.2, dh);
  }
  c.setTransform(scale, 0, 0, scale, 0, 0);
}
