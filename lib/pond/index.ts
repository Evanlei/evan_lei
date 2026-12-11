// The koi pond behind the page, seen from above. Three stacked canvases:
//   water   WebGL floor, light and rocks, rendered at half resolution
//   shadow  flat silhouettes, blurred once by CSS instead of per frame
//   life    koi, lily pads, leaves, branches, the dragonfly, night lights
// Scrolling the page moves down the pond at half speed. Moving the cursor
// pushes waves through the water; click to drop food and the koi come for it.

import { currentSky, type Sky } from "@/lib/sky";
import { loadArt, loadNightPond, type Art } from "./art";
import {
  BANK, drawKoi, drawKoiShadow, drawKoiSprite, makeKoi, makeKoiSprite, startle, updateKoi, type Food, type KoiSprite,
} from "./koi";
import { makeGarden } from "./garden";
import { makeWater } from "./water";
import { TAU } from "./util";

const PARALLAX = 0.5;

const LIGHT: Record<Sky, { light: [number, number, number]; night: number }> = {
  dawn: { light: [1.05, 0.95, 0.96], night: 0 },
  day: { light: [1, 1, 1], night: 0 },
  dusk: { light: [1.08, 0.92, 0.8], night: 0.2 },
  night: { light: [1, 1, 1], night: 1 },
};

type Ripple = { x: number; y: number; t: number; size: number };

export function startPond(root: HTMLElement): () => void {
  const [waterCv, shadowCv, lifeCv] = Array.from(root.querySelectorAll("canvas"));
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const water = makeWater(waterCv, !reduce);
  const sh = shadowCv.getContext("2d")!;
  const c = lifeCv.getContext("2d")!;

  let W = 0, H = 0, DPR = 1, worldH = 0;
  let fish = makeKoi(1, 1);
  let garden = makeGarden(1, 1, 1);
  const food: Food[] = [];
  const ripples: Ripple[] = [];
  let cursor: { x: number; y: number } | null = null;
  // last point the cursor pushed the water from
  let wake: { x: number; y: number } | null = null;
  let sky = currentSky();
  let lastTop = 0;
  // painted art: the code-drawn pond shows until this arrives
  let art: Art | null = null;
  let koiArt: KoiSprite[] = [];
  let nightAsked = false;
  let disposed = false;

  function build() {
    W = window.innerWidth;
    H = window.innerHeight;
    DPR = Math.min(window.devicePixelRatio || 1, 1.5);
    const docH = document.documentElement.scrollHeight;
    worldH = Math.max(H, (docH - H) * PARALLAX + H) + 200;
    water?.resize(W, H);
    shadowCv.width = Math.round(W * 0.5);
    shadowCv.height = Math.round(H * 0.5);
    lifeCv.width = Math.round(W * DPR);
    lifeCv.height = Math.round(H * DPR);
    fish = makeKoi(W, worldH);
    garden = makeGarden(W, H, worldH, art);
  }

  // a disturbance at a point in the pond (world coordinates). With the wave
  // simulation it pushes the water; without it, draw rings instead.
  const addRipple = (x: number, y: number, size = 1) => {
    if (water?.waves) {
      water.drop(x, y - window.scrollY * PARALLAX, 7 + 9 * size, 0.1 + 0.5 * size);
      return;
    }
    ripples.push({ x, y, t: 0, size });
    if (ripples.length > 30) ripples.shift();
  };

  // the water is never quite still: swimming koi push a gentle wake through
  // it, and now and then something touches the surface
  let wakeClock = 0;
  let nextPlip = 1.5;
  const stirWater = (dt: number, top: number) => {
    if (!water?.waves) return;
    wakeClock += dt;
    if (wakeClock > 0.14) {
      wakeClock = 0;
      for (const k of fish) {
        if (k.y < top - 60 || k.y > top + H + 60) continue;
        const fast = k.boost > 0 ? 2.5 : 1;
        water.drop(k.x, k.y - top, 9 + k.len * 0.05, 0.03 * k.speed * fast);
      }
    }
    nextPlip -= dt;
    if (nextPlip < 0) {
      nextPlip = 1.2 + Math.random() * 2.8;
      const x = (BANK + 0.04 + Math.random() * (0.92 - 2 * BANK)) * W;
      addRipple(x, top + Math.random() * H, 0.2 + Math.random() * 0.25);
    }
  };

  function frame(t: number, dt: number) {
    const top = window.scrollY * PARALLAX;
    const view = { top, h: H };
    const { light, night } = LIGHT[sky];

    // a hard scroll startles the fish on screen
    if (Math.abs(top - lastTop) > H * 0.05) startle(fish, W / 2, top + H / 2, H * 0.8);
    lastTop = top;

    updateKoi(fish, dt, t, W, view, cursor ? { x: cursor.x, y: cursor.y + top } : null, food);
    garden.update(dt, t, view, sky === "night", addRipple);
    stirWater(dt, top);

    // food floats a while; a koi that reaches a pellet eats it
    for (let i = food.length - 1; i >= 0; i--) {
      const f = food[i];
      f.age += dt;
      const eaten = fish.some((k) => Math.hypot(k.x - f.x, k.y - f.y) < k.len * 0.12);
      if (eaten) addRipple(f.x, f.y, 0.45);
      if (eaten || f.age > 14) food.splice(i, 1);
    }
    for (let i = ripples.length - 1; i >= 0; i--) {
      ripples[i].t += dt;
      if (ripples[i].t > 2) ripples.splice(i, 1);
    }

    water?.draw(t, top, night, light);

    // shadows: flat shapes, the CSS blur softens them
    sh.setTransform(0.5, 0, 0, 0.5, 0, 0);
    sh.clearRect(0, 0, W, H);
    sh.fillStyle = "#032a2e";
    for (const k of fish) {
      if (k.y < top - 200 || k.y > top + H + 200) continue;
      if (koiArt.length) drawKoiSprite(sh, k, koiArt[k.sprite % koiArt.length], -16, top - 24, 0.5, true);
      else drawKoiShadow(sh, k, -16, top - 24);
    }
    garden.shadows(sh, top, H, t);

    c.setTransform(DPR, 0, 0, DPR, 0, 0);
    c.imageSmoothingQuality = "high";
    c.clearRect(0, 0, W, H);
    for (const k of fish) {
      if (k.y < top - 200 || k.y > top + H + 200) continue;
      if (koiArt.length) drawKoiSprite(c, k, koiArt[k.sprite % koiArt.length], 0, top, DPR);
      else drawKoi(c, k, 0, top);
    }
    // the fish are under water: tint them toward the water color
    c.globalCompositeOperation = "source-atop";
    c.fillStyle = "rgba(70,150,150,.12)";
    c.fillRect(0, 0, W, H);
    c.globalCompositeOperation = "source-over";

    for (const r of ripples) {
      const y = r.y - top;
      if (y < -120 || y > H + 120) continue;
      for (let j = 0; j < 3; j++) {
        const rr = (r.t - j * 0.18) * 70 * r.size;
        if (rr <= 0) continue;
        const a = (1 - r.t / 2) * 0.5;
        c.lineWidth = 1.6;
        c.strokeStyle = `rgba(255,255,255,${a})`;
        c.beginPath();
        c.ellipse(r.x, y, rr, rr * 0.92, 0, 0, TAU);
        c.stroke();
        c.strokeStyle = `rgba(0,40,45,${a * 0.35})`;
        c.beginPath();
        c.ellipse(r.x, y + 2.5, rr, rr * 0.92, 0, 0, TAU);
        c.stroke();
      }
    }
    c.fillStyle = "#8a5a2b";
    for (const f of food) {
      const y = f.y - top;
      c.beginPath();
      c.arc(f.x + Math.sin(t * 2 + f.x) * 1.5, y, 2.6, 0, TAU);
      c.fill();
    }

    garden.draw(c, top, H, t);
    garden.drawAbove(c, top, H, t);

    if (night > 0) {
      c.globalCompositeOperation = "source-atop";
      c.fillStyle = `rgba(14,22,58,${0.55 * night})`;
      c.fillRect(0, 0, W, H);
      c.globalCompositeOperation = "source-over";
      if (sky === "night") garden.drawNight(c, top, H, t, night);
    }
  }

  // ---------- input ----------
  const html = document.documentElement;
  // the cursor is a glint of light on the water; over cards and links the
  // normal cursor comes back
  const dot = document.createElement("div");
  dot.className = "pond-dot";
  dot.setAttribute("aria-hidden", "true");
  document.body.appendChild(dot);
  const isSolid = (el: EventTarget | null) =>
    el instanceof Element && !!el.closest("a, button, input, .card, nav, .np");
  const isUi = (el: EventTarget | null) =>
    el instanceof Element && !!el.closest("a, button, .card, nav, .np, h1, h2, p, li, input, .section-title");

  const onMove = (e: PointerEvent) => {
    if (e.pointerType === "touch") return;
    const x = e.clientX, y = e.clientY;
    cursor = { x, y };
    const onWater = !reduce && !isSolid(e.target);
    html.classList.toggle("pond-cursor", onWater);
    dot.style.transform = `translate(${x}px, ${y}px)`;
    dot.style.opacity = onWater ? "1" : "0";
    if (!onWater || !water?.waves) { wake = null; return; }
    // push the water along the path the cursor took since the last event,
    // harder the faster it moves
    if (!wake) wake = { x, y };
    const dist = Math.hypot(x - wake.x, y - wake.y);
    const steps = Math.min(8, Math.floor(dist / 10));
    if (!steps) return;
    const push = (0.05 + 0.15 * Math.min(1, dist / 60)) / Math.max(1, steps * 0.4);
    for (let i = 1; i <= steps; i++) {
      const k = i / steps;
      water.drop(wake.x + (x - wake.x) * k, wake.y + (y - wake.y) * k, 11, push);
    }
    wake = { x, y };
  };
  const onLeave = () => {
    cursor = null;
    wake = null;
    dot.style.opacity = "0";
    html.classList.remove("pond-cursor");
  };
  const onDown = (e: PointerEvent) => {
    if (isUi(e.target)) return;
    const top = window.scrollY * PARALLAX;
    const x = e.clientX, y = e.clientY + top;
    addRipple(x, y, 1);
    for (let i = 0; i < 4; i++) food.push({ x: x + (Math.random() - 0.5) * 34, y: y + (Math.random() - 0.5) * 34, age: 0 });
    if (food.length > 24) food.splice(0, food.length - 24);
  };

  build();
  window.addEventListener("pointermove", onMove, { passive: true });
  window.addEventListener("pointerdown", onDown);
  document.addEventListener("pointerleave", onLeave);

  let raf = 0, last = performance.now(), t = 0, running = false;
  const loop = (now: number) => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    t += dt;
    frame(t, dt);
    raf = requestAnimationFrame(loop);
  };
  const start = () => {
    if (running || reduce) return;
    running = true;
    last = performance.now();
    raf = requestAnimationFrame(loop);
  };
  const stop = () => { running = false; cancelAnimationFrame(raf); };
  // stop drawing entirely while the tab is hidden
  const onVis = () => (document.hidden ? stop() : start());
  document.addEventListener("visibilitychange", onVis);

  // the page height decides how big the pond is
  let lastDoc = 0;
  const ro = new ResizeObserver(() => {
    const d = document.documentElement.scrollHeight;
    if (Math.abs(d - lastDoc) < 40 && W === window.innerWidth) return;
    lastDoc = d;
    build();
    if (reduce) frame(0, 0);
  });
  ro.observe(document.body);
  const onResize = () => { build(); if (reduce) frame(0, 0); };
  window.addEventListener("resize", onResize);
  const onScrollStill = () => { if (reduce) frame(0, 0); };
  window.addEventListener("scroll", onScrollStill, { passive: true });
  // the night picture is only fetched once it gets dark
  const askNight = () => {
    if (nightAsked || !art || (sky !== "night" && sky !== "dusk")) return;
    nightAsked = true;
    loadNightPond().then((img) => {
      if (disposed || !img) return;
      water?.setPicture(img, true);
      if (reduce) frame(0, 0);
    });
  };
  const skyTimer = window.setInterval(() => { sky = currentSky(); askNight(); }, 60000);
  loadArt().then((a) => {
    if (disposed || !a) return;
    art = a;
    koiArt = a.koi.map(makeKoiSprite);
    water?.setPicture(a.pond);
    garden = makeGarden(W, H, worldH, art);
    askNight();
    if (reduce) frame(0, 0);
  });

  if (reduce) frame(0, 0);
  else start();

  return () => {
    disposed = true;
    stop();
    ro.disconnect();
    window.clearInterval(skyTimer);
    window.removeEventListener("pointermove", onMove);
    window.removeEventListener("pointerdown", onDown);
    document.removeEventListener("pointerleave", onLeave);
    document.removeEventListener("visibilitychange", onVis);
    window.removeEventListener("resize", onResize);
    window.removeEventListener("scroll", onScrollStill);
    html.classList.remove("pond-cursor");
    dot.remove();
  };
}
