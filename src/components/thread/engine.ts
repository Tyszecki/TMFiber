"use client";

import { useEffect, useRef, useState, useSyncExternalStore, type RefObject } from "react";

/*
 * Small scroll engine for the home page ("Jedna nić"): one requestAnimationFrame loop for all scenes.
 * Animations are tied to the scroll position, never to time (except the short intro and ambient loops),
 * so scrolling back rewinds a scene.
 */

export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
/** 0 → 1 while `p` goes from `a` to `b`. */
export const lin = (p: number, a: number, b: number) => clamp((p - a) / (b - a));
export const easeInOut = (t: number) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
export const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);
export const easeIn = (t: number) => t * t * t;
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;

type Sub = {
  el: () => HTMLElement | null;
  stage: () => HTMLElement | null;
  draw: (p: number) => void;
};

const subs = new Set<Sub>();
const after = new Set<() => void>();
let raf = 0;
let listening = false;

function progressOf(s: Sub): number | null {
  const el = s.el();
  if (!el) return null;
  const r = el.getBoundingClientRect();
  const vh = window.innerHeight;
  if (r.bottom < -vh * 0.5 || r.top > vh * 1.5) return null;
  return sceneProgress(el, s.stage(), r);
}

/** Scroll progress (0–1) of a section; pinned when `stage` is a sticky child that is actually pinned. */
export function sceneProgress(el: HTMLElement, stage: HTMLElement | null, rect?: DOMRect): number {
  const r = rect ?? el.getBoundingClientRect();
  const vh = window.innerHeight;
  const cs = stage ? getComputedStyle(stage) : null;
  if (stage && cs?.position === "sticky") {
    // Pinned scene: the stage sticks below the header while the section scrolls past.
    const top = parseFloat(cs.top) || 0;
    const total = el.offsetHeight - stage.offsetHeight;
    return total > 0 ? clamp((top - r.top) / total) : 0;
  }
  // Scene in the normal flow: 0 when its top enters at the bottom, 1 when its bottom leaves at the top.
  return clamp((vh - r.top) / (vh + r.height));
}

function tick() {
  raf = 0;
  for (const s of subs) {
    const p = progressOf(s);
    if (p !== null) s.draw(p);
  }
  for (const f of after) f();
}

export function requestFrame() {
  if (!raf && typeof window !== "undefined") raf = requestAnimationFrame(tick);
}

function listen() {
  if (listening) return;
  listening = true;
  window.addEventListener("scroll", requestFrame, { passive: true });
  window.addEventListener("resize", requestFrame);
}

/**
 * Calls `draw(progress)` on every scroll frame while the section is near the viewport.
 * With `stageRef` the section is pinned (sticky stage) and progress runs over the pinned distance.
 */
export function useScrollScene(
  sectionRef: RefObject<HTMLElement | null>,
  stageRef: RefObject<HTMLElement | null> | null,
  draw: (p: number) => void,
) {
  const drawRef = useRef(draw);
  useEffect(() => {
    drawRef.current = draw;
    requestFrame();
  });
  useEffect(() => {
    listen();
    const sub: Sub = {
      el: () => sectionRef.current,
      stage: () => stageRef?.current ?? null,
      draw: (p) => drawRef.current(p),
    };
    subs.add(sub);
    requestFrame();
    return () => {
      subs.delete(sub);
    };
  }, [sectionRef, stageRef]);
}

/** Runs `fn` after all scenes on every scroll frame (used by the HUD). */
export function useAfterFrame(fn: () => void) {
  const fnRef = useRef(fn);
  useEffect(() => {
    fnRef.current = fn;
  });
  useEffect(() => {
    listen();
    const f = () => fnRef.current();
    after.add(f);
    requestFrame();
    return () => {
      after.delete(f);
    };
  }, []);
}

/** True while the element is on (or close to) the screen. */
export function useOnScreen(ref: RefObject<HTMLElement | null>, margin = "100px") {
  const [on, setOn] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setOn(e.isIntersecting), { rootMargin: margin });
    io.observe(el);
    return () => io.disconnect();
  }, [ref, margin]);
  return on;
}

/** Size of an element in CSS pixels, updated on resize. */
export function useSize(ref: RefObject<HTMLElement | null>) {
  const [size, setSize] = useState({ w: 0, h: 0 });
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const update = () => setSize({ w: el.clientWidth, h: el.clientHeight });
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, [ref]);
  return size;
}

/** Time-based loop (ambient animation) that only runs while `active` is true. */
export function useLoop(active: boolean, fn: (t: number, dt: number) => void) {
  const fnRef = useRef(fn);
  useEffect(() => {
    fnRef.current = fn;
  });
  useEffect(() => {
    if (!active) return;
    let id = 0;
    let last = performance.now();
    const loop = (t: number) => {
      const dt = Math.min(64, t - last);
      last = t;
      fnRef.current(t, dt);
      id = requestAnimationFrame(loop);
    };
    id = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(id);
  }, [active]);
}

/** Canvas sized to its box (device pixel ratio capped at 2). Returns the 2D context scaled to CSS pixels. */
export function fitCanvas(canvas: HTMLCanvasElement, w: number, h: number, maxDpr = 2) {
  const dpr = Math.min(maxDpr, window.devicePixelRatio || 1);
  const cw = Math.max(1, Math.round(w * dpr));
  const ch = Math.max(1, Math.round(h * dpr));
  if (canvas.width !== cw || canvas.height !== ch) {
    canvas.width = cw;
    canvas.height = ch;
  }
  const ctx = canvas.getContext("2d");
  ctx?.setTransform(dpr, 0, 0, dpr, 0, 0);
  return ctx;
}

/** Deterministic pseudo-random numbers (same picture on every visit). */
export function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const RM_QUERY = "(prefers-reduced-motion: reduce)";
function subscribeRM(cb: () => void) {
  const mq = window.matchMedia(RM_QUERY);
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
}

/** True when the visitor asked the system for reduced motion (every scene then shows one still frame). */
export function useReducedMotion() {
  return useSyncExternalStore(
    subscribeRM,
    () => window.matchMedia(RM_QUERY).matches,
    () => false,
  );
}

export type PointerState = { x: number; y: number; inside: boolean; moved: number };

/** Pointer (mouse or finger) position relative to an element, kept in a ref (no re-renders). */
export function usePointer(ref: RefObject<HTMLElement | null>) {
  const state = useRef<PointerState>({ x: -1e4, y: -1e4, inside: false, moved: 0 });
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const move = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      state.current.x = e.clientX - r.left;
      state.current.y = e.clientY - r.top;
      state.current.inside = true;
      state.current.moved = performance.now();
    };
    const leave = () => {
      state.current.inside = false;
    };
    el.addEventListener("pointermove", move, { passive: true });
    el.addEventListener("pointerdown", move, { passive: true });
    el.addEventListener("pointerleave", leave);
    return () => {
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerdown", move);
      el.removeEventListener("pointerleave", leave);
    };
  }, [ref]);
  return state;
}

/* ---------------- Drawing the thread of light ---------------- */

export const COLORS = {
  bg: "#07080a",
  core: "#f2fdff",
  glow: "59,227,255",
  text: "#e9ecef",
  muted: "#7a818a",
  amber: "#ffb020",
  line: "#2a3038",
};

/** Strokes a path as the glowing fibre: soft cyan halo layers and a white core. Bloom only on the thread. */
export function strokeThread(ctx: CanvasRenderingContext2D, path: Path2D, width = 1.6, alpha = 1) {
  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  const halo: [number, number][] = [
    [9, 0.05],
    [5.5, 0.1],
    [3, 0.22],
  ];
  for (const [w, a] of halo) {
    ctx.strokeStyle = `rgba(${COLORS.glow},${a * alpha})`;
    ctx.lineWidth = width * w;
    ctx.stroke(path);
  }
  ctx.strokeStyle = `rgba(242,253,255,${alpha})`;
  ctx.lineWidth = width;
  ctx.stroke(path);
  ctx.restore();
}

/** A glowing point (spark, head of the thread). */
export function drawSpark(ctx: CanvasRenderingContext2D, x: number, y: number, r = 3, alpha = 1) {
  ctx.save();
  const g = ctx.createRadialGradient(x, y, 0, x, y, r * 6);
  g.addColorStop(0, `rgba(242,253,255,${alpha})`);
  g.addColorStop(0.18, `rgba(${COLORS.glow},${0.55 * alpha})`);
  g.addColorStop(1, `rgba(${COLORS.glow},0)`);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r * 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/* ---------------- HUD state shared by the scenes ---------------- */

/** Jamming level in scene 3 for its scroll progress (shared by the scene and the HUD's RADIO bar). */
export const jamLevel = (p: number) => lin(p, 0.1, 0.62);

/** Kilometres travelled on the map in scene 5 for its scroll progress (shared by the scene and the HUD). */
export const travelKm = (p: number) => 20 * easeInOut(lin(p, 0.06, 0.9));

const SEEN_KEY = "tmf-thread-seen";
let seen: boolean | null = null;
/** Repeat visit: the intro was already played on this device (read once per page load). */
export function wasIntroSeen(): boolean {
  if (seen === null) {
    try {
      seen = window.localStorage.getItem(SEEN_KEY) === "1";
    } catch {
      seen = false;
    }
  }
  return seen;
}
export function markIntroSeen() {
  wasIntroSeen();
  try {
    window.localStorage.setItem(SEEN_KEY, "1");
  } catch {
    /* private mode – ignore */
  }
}

/**
 * Keyboard support for pinned scenes: when focus lands on an element that is still hidden at the current
 * scroll position, scroll to the progress given in the nearest `data-at` attribute.
 */
export function revealOnFocus(section: HTMLElement | null, stage: HTMLElement | null, target: EventTarget | null) {
  if (!section || !stage || !(target instanceof Element)) return;
  const holder = target.closest<HTMLElement>("[data-at]");
  if (!holder || getComputedStyle(stage).position !== "sticky") return;
  const at = Number(holder.dataset.at);
  if (sceneProgress(section, stage) >= at) return;
  const top = parseFloat(getComputedStyle(stage).top) || 0;
  const y = window.scrollY + section.getBoundingClientRect().top - top + at * (section.offsetHeight - stage.offsetHeight);
  window.scrollTo({ top: y, behavior: "instant" });
}

/** Light travels about 4.9 µs per kilometre in glass (refractive index ≈ 1.47). */
export const US_PER_KM = 4.9;

/** 1 inside [a, b] with soft edges of width `edge` (text that appears and leaves during a scene). */
export const fadeWindow = (p: number, a: number, b: number, edge = 0.04) =>
  Math.min(lin(p, a, a + edge), 1 - lin(p, b - edge, b));

/** Sets opacity/offset of caption elements (data-cap) from their windows; last caption may stay (b = 2). */
export function setCaptions(els: (HTMLElement | null)[], p: number, windows: [number, number][]) {
  els.forEach((el, i) => {
    if (!el) return;
    const [a, b] = windows[i];
    const o = fadeWindow(p, a, b);
    el.style.opacity = o.toFixed(3);
    el.style.translate = `0 ${((1 - o) * (p < a + 0.04 ? 12 : -12)).toFixed(1)}px`;
    el.style.visibility = o < 0.01 ? "hidden" : "visible";
  });
}
