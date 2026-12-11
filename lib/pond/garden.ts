// Everything on or above the water: lily pads with lotus flowers, maple branches
// hanging over the banks, leaves that fall and float, petals, a dragonfly by day,
// and floating lanterns and fireflies at night.
// Each shape is painted once into a small sprite and stamped every frame, which
// is far cheaper than redrawing gradients and paths 60 times a second. When the
// painted art has loaded, the lily pads, lotus flowers and maple leaves use it.

import type { Art } from "./art";
import { BANK } from "./koi";
import { TAU, clamp, seeded } from "./util";

type Ctx = CanvasRenderingContext2D;
/** A prepainted image and its size in CSS pixels. */
type Sprite = { img: HTMLCanvasElement; w: number; h: number };

function sprite(w: number, h: number, paint: (c: Ctx) => void, k = 2): Sprite {
  const cv = document.createElement("canvas");
  cv.width = Math.ceil(w * k);
  cv.height = Math.ceil(h * k);
  const c = cv.getContext("2d")!;
  c.scale(k, k);
  paint(c);
  return { img: cv, w, h };
}

/** A painted image scaled to `w` CSS pixels wide, optionally recolored. */
function artSprite(img: HTMLImageElement, w: number, filter = "none"): Sprite {
  const h = (w * img.height) / img.width;
  return sprite(w, h, (c) => {
    c.imageSmoothingQuality = "high";
    c.filter = filter;
    c.drawImage(img, 0, 0, w, h);
  }, 4); // painted art keeps extra detail for zoomed-in and high-density screens
}

function stamp(c: Ctx, spr: Sprite, x: number, y: number, a: number, s = 1, alpha = 1) {
  c.save();
  c.globalAlpha = alpha;
  c.translate(x, y);
  c.rotate(a);
  c.drawImage(spr.img, (-spr.w / 2) * s, (-spr.h / 2) * s, spr.w * s, spr.h * s);
  c.restore();
}

// ---------- sprites ----------

const MAPLE = [
  ["#ea573b", "#bf2e23"],
  ["#f08a3c", "#d0552a"],
  ["#f2b84a", "#d48a2e"],
  ["#d9443a", "#9e2420"],
];

function mapleSprite(r: number, col: string[]) {
  return sprite(r * 2 + 4, r * 2 + 4, (c) => {
    c.translate(r + 2, r + 2);
    const g = c.createRadialGradient(0, 0, 0, 0, 0, r);
    g.addColorStop(0, col[0]);
    g.addColorStop(1, col[1]);
    c.fillStyle = g;
    c.beginPath();
    for (let i = 0; i < 5; i++) {
      const a = -Math.PI / 2 + (i * TAU) / 5;
      c.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      c.lineTo(Math.cos(a + 0.33) * r * 0.5, Math.sin(a + 0.33) * r * 0.5);
      c.lineTo(Math.cos(a + 0.63) * r * 0.36, Math.sin(a + 0.63) * r * 0.36);
      c.lineTo(Math.cos(a + 0.93) * r * 0.5, Math.sin(a + 0.93) * r * 0.5);
    }
    c.closePath();
    c.fill();
    c.strokeStyle = "rgba(110,20,15,.35)";
    c.lineWidth = 0.8;
    c.beginPath();
    for (let i = 0; i < 5; i++) {
      const a = -Math.PI / 2 + (i * TAU) / 5;
      c.moveTo(0, 0);
      c.lineTo(Math.cos(a) * r * 0.85, Math.sin(a) * r * 0.85);
    }
    c.moveTo(0, 0);
    c.lineTo(0, r * 0.6);
    c.stroke();
  });
}

function padSprite(r: number, lotus: boolean, rnd: () => number) {
  return sprite(r * 2 + 6, r * 2 + 6, (c) => {
    c.translate(r + 3, r + 3);
    const g = c.createRadialGradient(-r * 0.2, -r * 0.25, r * 0.1, 0, 0, r);
    g.addColorStop(0, "#9fc76c");
    g.addColorStop(0.7, "#5f9a45");
    g.addColorStop(1, "#3d7032");
    c.fillStyle = g;
    c.beginPath();
    c.moveTo(0, 0);
    c.arc(0, 0, r, 0.13, TAU - 0.13);
    c.closePath();
    c.fill();
    c.strokeStyle = "rgba(30,60,25,.3)";
    c.lineWidth = 1;
    for (let i = 0; i < 9; i++) {
      const a = 0.3 + (i * (TAU - 0.6)) / 8;
      c.beginPath();
      c.moveTo(0, 0);
      c.lineTo(Math.cos(a) * r * 0.92, Math.sin(a) * r * 0.92);
      c.stroke();
    }
    c.strokeStyle = "rgba(220,240,190,.35)";
    c.lineWidth = 1.5;
    c.beginPath();
    c.arc(0, 0, r - 1, 0.16, TAU - 0.16);
    c.stroke();
    c.fillStyle = "rgba(255,255,255,.16)";
    c.beginPath();
    c.ellipse(-r * 0.3, -r * 0.35, r * 0.35, r * 0.14, -0.5, 0, TAU);
    c.fill();
    if (!lotus) return;
    const fr = r * 0.6, off = rnd() * TAU;
    c.translate(-r * 0.12, r * 0.08);
    c.fillStyle = "rgba(0,40,30,.25)";
    c.beginPath();
    c.arc(3, 4, fr * 0.85, 0, TAU);
    c.fill();
    for (let ring = 0; ring < 3; ring++) {
      const n = 8 - ring * 2, rr = fr * (1 - ring * 0.24);
      for (let i = 0; i < n; i++) {
        c.save();
        c.rotate((i / n) * TAU + ring * 0.4 + off);
        const pg = c.createLinearGradient(0, 0, 0, -rr);
        pg.addColorStop(0, ring === 2 ? "#fff4f7" : "#f8d9e1");
        pg.addColorStop(0.7, "#f3aabe");
        pg.addColorStop(1, "#df6f8f");
        c.fillStyle = pg;
        c.beginPath();
        c.moveTo(0, 0);
        c.quadraticCurveTo(rr * 0.42, -rr * 0.5, 0, -rr);
        c.quadraticCurveTo(-rr * 0.42, -rr * 0.5, 0, 0);
        c.fill();
        c.strokeStyle = "rgba(170,60,95,.22)";
        c.lineWidth = 0.7;
        c.stroke();
        c.restore();
      }
    }
    c.fillStyle = "#f1d36b";
    c.beginPath();
    c.arc(0, 0, fr * 0.18, 0, TAU);
    c.fill();
  });
}

const PETAL = () =>
  sprite(20, 14, (c) => {
    const g = c.createLinearGradient(0, 0, 20, 0);
    g.addColorStop(0, "#fde6ec");
    g.addColorStop(1, "#f0a3b8");
    c.fillStyle = g;
    c.beginPath();
    c.ellipse(10, 7, 9, 5.5, 0, 0, TAU);
    c.fill();
  });

const GLOW = (r: number, col: string) =>
  sprite(r * 2, r * 2, (c) => {
    const g = c.createRadialGradient(r, r, 0, r, r, r);
    g.addColorStop(0, col);
    g.addColorStop(1, "rgba(0,0,0,0)");
    c.fillStyle = g;
    c.fillRect(0, 0, r * 2, r * 2);
  });

const LANTERN = () =>
  sprite(44, 44, (c) => {
    c.translate(22, 22);
    // a paper lantern seen from above: a glowing square with a dark frame
    c.fillStyle = "#3a2a22";
    c.fillRect(-15, -15, 30, 30);
    const g = c.createRadialGradient(0, 0, 2, 0, 0, 16);
    g.addColorStop(0, "#fff6d8");
    g.addColorStop(0.6, "#ffcf7a");
    g.addColorStop(1, "#e9893d");
    c.fillStyle = g;
    c.fillRect(-13, -13, 26, 26);
    c.strokeStyle = "rgba(120,60,30,.5)";
    c.lineWidth = 1;
    c.strokeRect(-6.5, -13, 13, 26);
    c.strokeRect(-13, -6.5, 26, 13);
  });

// ---------- the garden ----------

type Pad = { x: number; y: number; a: number; n: number; r: number; img: Sprite; s: number; lotus: boolean };
type Leaf = { s: number; o: number; a: number; ph: number; img: number; size: number };
type Branch = { x: number; y: number; ang: number; len: number; leaves: Leaf[]; side: number };
type Floater = { x: number; y: number; a: number; spin: number; vx: number; vy: number; img: number; size: number; age: number; z: number; kind: "leaf" | "petal" };
type Dragonfly = { x: number; y: number; tx: number; ty: number; a: number; rest: number; hops: number; on: boolean; wait: number };

export type Garden = ReturnType<typeof makeGarden>;

/** Maple leaf tints made from the one painted leaf. */
const LEAF_TINTS = ["none", "hue-rotate(14deg) saturate(1.1)", "hue-rotate(28deg) brightness(1.08)", "brightness(.8) saturate(1.15)"];
const PAD_ART_W = 120;
const LOTUS_ART_W = 70;

export function makeGarden(W: number, H: number, worldH: number, art?: Art | null) {
  const rnd = seeded(77);
  const narrow = W < 700;
  const leafR = narrow ? 13 : 17;
  const leafImgs = art
    ? LEAF_TINTS.map((f) => artSprite(art.maple, leafR * 2.3, f))
    : MAPLE.map((col) => mapleSprite(leafR, col));
  const padArt = art ? art.pads.map((img) => artSprite(img, PAD_ART_W)) : null;
  const lotusArt = art ? artSprite(art.lotus, LOTUS_ART_W) : null;
  const makePad = (x: number, y: number, r: number, lotus: boolean): Pad => {
    const a = rnd(0, TAU), n = rnd(0, TAU);
    if (padArt) {
      // the older, spotted pad turns up about one time in three
      const img = padArt[rnd() < 0.33 ? 1 : 0];
      return { x, y, a, n, r, img, s: (r * 2.15) / PAD_ART_W, lotus };
    }
    return { x, y, a, n, r, img: padSprite(r, lotus, rnd), s: 1, lotus: false };
  };
  const petal = PETAL();
  const glowWarm = GLOW(70, "rgba(255,190,110,.5)");
  const glowFly = GLOW(14, "rgba(220,255,150,.9)");
  const lantern = LANTERN();

  // lily pads float near the banks, on the water, so text stays clear
  const pads: Pad[] = [];
  const padCount = clamp(Math.round(worldH / 140), 8, 60);
  for (let i = 0; i < padCount; i++) {
    const left = i % 2 === 0;
    const r = rnd(24, 52) * (narrow ? 0.7 : 1);
    const x = (left ? rnd(BANK, BANK + 0.1) : 1 - rnd(BANK, BANK + 0.1)) * W;
    const y = rnd(0, worldH);
    const lotus = rnd() < 0.3;
    pads.push(makePad(x, y, r, lotus));
    // pads grow in little groups
    if (rnd() < 0.6) {
      const r2 = r * rnd(0.5, 0.8);
      pads.push(makePad(x + rnd(-1, 1) * r * 1.6, y + rnd(0.9, 1.5) * r, r2, false));
    }
  }

  // maple branches reach in from the banks, alternating sides
  const branches: Branch[] = [];
  for (let y = H * 0.02, i = 0; y < worldH; y += H * rnd(0.9, 1.3), i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const len = (narrow ? 0.42 : 0.3) * Math.min(W, 1400) * rnd(0.85, 1.15);
    const leaves: Leaf[] = [];
    for (let k = 0; k < (narrow ? 40 : 60); k++) {
      const s = rnd(0.15, 1);
      leaves.push({ s, o: rnd(-0.16, 0.16) * s + rnd(-0.05, 0.05), a: rnd(0, TAU), ph: rnd(0, TAU), img: Math.floor(rnd(0, leafImgs.length)), size: rnd(0.8, 1.25) });
    }
    branches.push({ x: side < 0 ? -10 : W + 10, y, ang: side < 0 ? rnd(0.25, 0.6) : Math.PI - rnd(0.25, 0.6), len, leaves, side });
  }

  const floaters: Floater[] = [];
  for (let i = 0; i < worldH / 90; i++) {
    floaters.push({ x: rnd(BANK, 1 - BANK) * W, y: rnd(0, worldH), a: rnd(0, TAU), spin: rnd(-0.1, 0.1), vx: rnd(-4, 4), vy: rnd(-3, 3), img: 0, size: rnd(0.7, 1.1), age: rnd(0, 20), z: 0, kind: "petal" });
  }

  const lanterns = Array.from({ length: clamp(Math.round(worldH / 500), 3, 14) }, () => ({ x: rnd(BANK + 0.05, 0.95 - BANK) * W, y: rnd(0, worldH), a: rnd(0, TAU), ph: rnd(0, TAU) }));
  const flies = Array.from({ length: clamp(Math.round(worldH / 60), 20, 90) }, () => {
    const left = rnd() < 0.5;
    return { x: left ? rnd(0, 0.2) * W : rnd(0.8, 1) * W, y: rnd(0, worldH), ph: rnd(0, TAU), sp: rnd(0.5, 1.2) };
  });

  const fly: Dragonfly = { x: -100, y: 0, tx: 0, ty: 0, a: 0, rest: 0, hops: 0, on: false, wait: 6 };
  let nextFall = 2;

  function leafWorld(b: Branch, l: Leaf, t: number) {
    const sway = Math.sin(t * 0.6 + b.y * 0.01) * 0.015;
    const ang = b.ang + sway;
    const along = b.len * l.s, across = b.len * l.o;
    return {
      x: b.x + Math.cos(ang) * along - Math.sin(ang) * across,
      y: b.y + Math.sin(ang) * along + Math.cos(ang) * across,
      a: l.a + ang + Math.sin(t + l.ph) * 0.06,
    };
  }

  return {
    /** Advance everything. `ripple` is called when a leaf lands on the water. */
    update(dt: number, t: number, view: { top: number; h: number }, night: boolean, ripple: (x: number, y: number, size: number) => void) {
      // a leaf lets go now and then from a branch on screen
      nextFall -= dt;
      if (nextFall <= 0) {
        nextFall = 2.5 + Math.random() * 3.5;
        const onScreen = branches.filter((b) => b.y > view.top - 200 && b.y < view.top + view.h + 200);
        const b = onScreen[Math.floor(Math.random() * onScreen.length)];
        if (b) {
          const l = b.leaves[Math.floor(Math.random() * b.leaves.length)];
          const p = leafWorld(b, l, t);
          floaters.push({ x: p.x, y: p.y, a: p.a, spin: (Math.random() - 0.5) * 3, vx: -b.side * (10 + Math.random() * 25), vy: 8 + Math.random() * 14, img: l.img, size: l.size, age: 0, z: 1, kind: "leaf" });
        }
      }
      for (let i = floaters.length - 1; i >= 0; i--) {
        const f = floaters[i];
        f.age += dt;
        if (f.z > 0) {
          // falling: flutter side to side, then land with a ripple
          f.z -= dt / 3.2;
          f.x += (f.vx + Math.sin(f.age * 3) * 30) * dt;
          f.y += f.vy * dt;
          f.a += f.spin * dt;
          if (f.z <= 0) {
            f.z = 0;
            f.vx *= 0.15;
            f.vy *= 0.15;
            f.spin *= 0.08;
            ripple(f.x, f.y, 0.7);
          }
        } else {
          f.x += (f.vx + Math.sin(t * 0.2 + i) * 2) * dt;
          f.y += f.vy * dt;
          f.a += f.spin * dt;
        }
        if (f.kind === "leaf" && f.age > 60) floaters.splice(i, 1);
      }

      // dragonfly: darts between spots, rests, then leaves (daytime only)
      if (night) { fly.on = false; return; }
      if (!fly.on) {
        fly.wait -= dt;
        if (fly.wait <= 0) {
          fly.on = true;
          fly.hops = 4 + Math.floor(Math.random() * 4);
          fly.x = Math.random() < 0.5 ? -40 : W + 40;
          fly.y = view.top + view.h * (0.2 + Math.random() * 0.6);
          fly.rest = 0;
          fly.tx = W * (0.15 + Math.random() * 0.7);
          fly.ty = view.top + view.h * (0.15 + Math.random() * 0.7);
        }
        return;
      }
      const dx = fly.tx - fly.x, dy = fly.ty - fly.y, d = Math.hypot(dx, dy);
      if (d > 4) {
        fly.a = Math.atan2(dy, dx);
        const v = Math.min(d * 4, 520);
        fly.x += (dx / d) * v * dt;
        fly.y += (dy / d) * v * dt;
      } else {
        fly.rest += dt;
        if (fly.rest > 0.6 + Math.random() * 1.4) {
          fly.rest = 0;
          fly.hops--;
          if (fly.hops <= 0) {
            fly.tx = fly.x < W / 2 ? -80 : W + 80;
            fly.ty = fly.y - 120;
            if (fly.x < -60 || fly.x > W + 60) { fly.on = false; fly.wait = 15 + Math.random() * 20; }
          } else {
            fly.tx = clamp(fly.x + (Math.random() - 0.5) * 420, 30, W - 30);
            fly.ty = clamp(fly.y + (Math.random() - 0.5) * 300, view.top + 40, view.top + view.h - 40);
          }
        }
      }
      if (fly.hops <= 0 && (fly.x < -60 || fly.x > W + 60)) { fly.on = false; fly.wait = 15 + Math.random() * 20; }
    },

    /** Flat shapes for the blurred shadow layer. Things higher up cast shadows further away. */
    shadows(c: Ctx, top: number, h: number, t: number) {
      const vis = (y: number, m = 120) => y > top - m && y < top + h + m;
      for (const p of pads) if (vis(p.y)) { c.beginPath(); c.arc(p.x + 14, p.y - top + 20, p.r, 0, TAU); c.fill(); }
      for (const f of floaters) if (vis(f.y)) {
        const off = 10 + f.z * 70;
        c.beginPath();
        c.arc(f.x + off, f.y - top + off * 1.3, (f.kind === "leaf" ? 12 : 6) * f.size, 0, TAU);
        c.fill();
      }
      for (const b of branches) {
        if (!vis(b.y, b.len)) continue;
        c.save();
        c.translate(55, 75);
        for (const l of b.leaves) {
          const p = leafWorld(b, l, t);
          c.beginPath();
          c.arc(p.x, p.y - top, 13 * l.size, 0, TAU);
          c.fill();
        }
        c.restore();
      }
      if (fly.on) { c.beginPath(); c.ellipse(fly.x + 40, fly.y - top + 55, 16, 4, fly.a, 0, TAU); c.fill(); }
    },

    draw(c: Ctx, top: number, h: number, t: number) {
      const vis = (y: number, m = 120) => y > top - m && y < top + h + m;
      for (const p of pads) {
        if (!vis(p.y)) continue;
        const x = p.x + Math.sin(t * 0.1 + p.n) * 5, a = p.a + Math.sin(t * 0.2 + p.n) * 0.04;
        stamp(c, p.img, x, p.y - top, a, p.s);
        if (p.lotus && lotusArt) stamp(c, lotusArt, x - p.r * 0.12, p.y - top + p.r * 0.08, a * 0.5, (p.r * 1.25) / LOTUS_ART_W);
      }
      for (const f of floaters) if (vis(f.y)) {
        const img = f.kind === "leaf" ? leafImgs[f.img] : petal;
        stamp(c, img, f.x, f.y - top, f.a, f.size * (1 + f.z * 0.45), f.kind === "leaf" && f.age > 50 ? (60 - f.age) / 10 : 1);
      }
    },

    /** Branches hang above everything else, so they draw last. */
    drawAbove(c: Ctx, top: number, h: number, t: number) {
      for (const b of branches) {
        if (!(b.y > top - b.len && b.y < top + h + b.len)) continue;
        const sway = Math.sin(t * 0.6 + b.y * 0.01) * 0.015;
        c.save();
        c.translate(b.x, b.y - top);
        c.rotate(b.ang + sway);
        c.strokeStyle = "#3a2a22";
        c.lineCap = "round";
        c.lineWidth = 11;
        c.beginPath();
        c.moveTo(0, 0);
        c.quadraticCurveTo(b.len * 0.5, -b.len * 0.06, b.len, b.len * 0.04);
        c.stroke();
        c.lineWidth = 5;
        c.beginPath();
        c.moveTo(b.len * 0.45, -b.len * 0.03);
        c.quadraticCurveTo(b.len * 0.6, b.len * 0.12, b.len * 0.72, b.len * 0.2);
        c.stroke();
        c.restore();
        for (const l of b.leaves) {
          const p = leafWorld(b, l, t);
          stamp(c, leafImgs[l.img], p.x, p.y - top, p.a, l.size);
        }
      }
      if (fly.on) {
        const x = fly.x, y = fly.y - top, flap = Math.sin(t * 60) * 0.25;
        c.save();
        c.translate(x, y);
        c.rotate(fly.a);
        c.fillStyle = "rgba(225,240,255,.55)";
        for (const [ox, sx] of [[2, 1], [-4, 0.85]]) for (const s of [-1, 1]) {
          c.beginPath();
          c.ellipse(ox, s * 9 * sx, 3.2, 10 * sx, s * (0.2 + flap), 0, TAU);
          c.fill();
        }
        c.strokeStyle = "#1f5c6e";
        c.lineCap = "round";
        c.lineWidth = 2.4;
        c.beginPath();
        c.moveTo(6, 0);
        c.lineTo(-16, 0);
        c.stroke();
        c.fillStyle = "#1c4756";
        c.beginPath();
        c.arc(7, 0, 2.8, 0, TAU);
        c.fill();
        c.restore();
      }
    },

    /** Night only: lanterns floating on the water and fireflies along the banks. */
    drawNight(c: Ctx, top: number, h: number, t: number, amount: number) {
      if (amount <= 0) return;
      c.save();
      c.globalCompositeOperation = "lighter";
      for (const l of lanterns) {
        const x = l.x + Math.sin(t * 0.05 + l.ph) * 40, y = l.y + Math.cos(t * 0.04 + l.ph) * 30 - top;
        if (y < -100 || y > h + 100) continue;
        stamp(c, glowWarm, x, y, 0, 1 + Math.sin(t * 2 + l.ph) * 0.05, amount * 0.9);
      }
      c.globalCompositeOperation = "source-over";
      for (const l of lanterns) {
        const x = l.x + Math.sin(t * 0.05 + l.ph) * 40, y = l.y + Math.cos(t * 0.04 + l.ph) * 30 - top;
        if (y < -100 || y > h + 100) continue;
        stamp(c, lantern, x, y, l.a + t * 0.03, 1, amount);
      }
      c.globalCompositeOperation = "lighter";
      for (const f of flies) {
        const y = f.y + Math.sin(t * 0.3 * f.sp + f.ph) * 40 - top;
        if (y < -20 || y > h + 20) continue;
        const blink = Math.max(0, Math.sin(t * 1.7 * f.sp + f.ph * 3));
        if (blink < 0.05) continue;
        stamp(c, glowFly, f.x + Math.cos(t * 0.4 * f.sp + f.ph) * 30, y, 0, 1, amount * blink);
      }
      c.restore();
    },
  };
}
