"use client";

import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { ArrowDown } from "lucide-react";
import {
  clamp,
  drawSpark,
  easeIn,
  easeInOut,
  fitCanvas,
  lin,
  markIntroSeen,
  mix,
  revealOnFocus,
  strokeThread,
  useLoop,
  useOnScreen,
  usePointer,
  useReducedMotion,
  useScrollScene,
  useSize,
  wasIntroSeen,
} from "./engine";
import s from "./thread.module.css";

type Phase = "noise" | "collapse" | "point";

const NOISE_MS = 1150;
const COLLAPSE_MS = 650;

/**
 * Scenes 0–1. Analogue FPV noise ("signal lost") collapses into one breathing point of light;
 * scrolling pulls the point down, leaving a line exactly as long as the scroll, and the thread writes the title.
 */
export function SceneIntro({ minKm, maxKm }: { minKm: number; maxKm: number }) {
  const t = useTranslations("Home.thread.intro");
  const reduced = useReducedMotion();
  const sectionRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const titleRef = useRef<HTMLDivElement>(null);
  const size = useSize(stageRef);
  const pointer = usePointer(stageRef);
  const onScreen = useOnScreen(sectionRef, "0px");
  const [phase, setPhase] = useState<Phase>("noise");

  const st = useRef({ p: 0, y0: 0, start: 0, wave: 0, vel: 0, buf: null as HTMLCanvasElement | null });

  // Intro timeline: at most ~2 s of noise on the first visit, skipped on repeat visits / reduced motion / deep links.
  useEffect(() => {
    const skip = reduced || wasIntroSeen() || window.scrollY > 40 || !!window.location.hash;
    markIntroSeen();
    if (skip) {
      const id = requestAnimationFrame(() => setPhase("point"));
      return () => cancelAnimationFrame(id);
    }
    st.current.start = performance.now();
    const a = window.setTimeout(() => setPhase("collapse"), NOISE_MS);
    const b = window.setTimeout(() => setPhase("point"), NOISE_MS + COLLAPSE_MS);
    const onScroll = () => {
      window.clearTimeout(a);
      window.clearTimeout(b);
      setPhase("point");
    };
    window.addEventListener("scroll", onScroll, { once: true, passive: true });
    return () => {
      window.clearTimeout(a);
      window.clearTimeout(b);
      window.removeEventListener("scroll", onScroll);
    };
  }, [reduced]);

  // Where the point rests: the middle of the screen, but always below the title block.
  useEffect(() => {
    const title = titleRef.current;
    if (!title) return;
    const y0 = Math.max(size.h * 0.52, title.offsetTop + title.offsetHeight + 28);
    st.current.y0 = y0;
    stageRef.current?.style.setProperty("--y0", `${y0}px`);
  }, [size]);

  useScrollScene(sectionRef, stageRef, (p) => {
    st.current.p = reduced ? 1 : p;
    const stage = stageRef.current;
    if (!stage || reduced) return;
    const set = (k: string, v: number) => stage.style.setProperty(k, v.toFixed(4));
    set("--s0", 1 - lin(p, 0.0, 0.1));
    set("--w1", easeInOut(lin(p, 0.1, 0.32)));
    set("--w2", easeInOut(lin(p, 0.3, 0.52)));
    set("--fill", lin(p, 0.5, 0.62));
    set("--pen", p > 0.1 && p < 0.53 ? 1 : 0);
    set("--sub", lin(p, 0.56, 0.68));
  });

  useLoop(onScreen && !reduced, (time) => {
    const canvas = canvasRef.current;
    if (!canvas || !size.w) return;
    const ctx = fitCanvas(canvas, size.w, size.h, 1.5);
    if (!ctx) return;
    const { w, h } = size;
    ctx.clearRect(0, 0, w, h);
    const cur = stageRef.current?.dataset.phase as Phase | undefined;

    if (cur === "noise" || cur === "collapse") {
      const c = cur === "collapse" ? clamp((time - st.current.start - NOISE_MS) / COLLAPSE_MS) : 0;
      drawNoise(ctx, w, h, time, pointer.current, c, st.current);
      return;
    }

    // Scene 1: the point is pulled down by the scroll and leaves the thread behind it.
    const y0 = st.current.y0 || h * 0.52;
    const drop = easeInOut(lin(st.current.p, 0.03, 0.72));
    const yEnd = mix(y0, h + 40, drop);
    const cx = w / 2;

    // The thread sways a little behind the cursor (spring).
    const ptr = pointer.current;
    let target = 0;
    if (ptr.inside && ptr.y > y0 && ptr.y < yEnd) {
      const dx = ptr.x - cx;
      target = clamp(dx, -220, 220) * 0.22 * Math.max(0, 1 - Math.abs(dx) / 260);
    }
    const k = st.current;
    k.vel = (k.vel + (target - k.wave) * 0.08) * 0.84;
    k.wave += k.vel;
    stageRef.current?.style.setProperty("--drop", `${yEnd - y0}px`);

    if (yEnd - y0 > 1) {
      const path = new Path2D();
      const cy = clamp(ptr.inside ? ptr.y : (y0 + yEnd) / 2, y0, yEnd);
      path.moveTo(cx, y0);
      path.quadraticCurveTo(cx + k.wave * 2, cy, cx, yEnd);
      strokeThread(ctx, path, 1.6);
      if (yEnd < h) drawSpark(ctx, cx, yEnd, 2.5, 0.9);
    }
  });

  return (
    <section
      ref={sectionRef}
      className={`${s.scene} ${s.intro}`}
      data-scene="intro"
      data-pin=""
      aria-labelledby="th-title"
    >
      <div
        ref={stageRef}
        className={s.stage}
        data-stage=""
        data-phase={reduced ? "point" : phase}
        onFocus={(e) => revealOnFocus(sectionRef.current, stageRef.current, e.target)}
      >
        <div className={s.noise} aria-hidden />
        <canvas ref={canvasRef} className={s.canvas} style={{ zIndex: 1 }} aria-hidden />
        <p className={s.lost} aria-hidden>
          {t("osd")}
        </p>

        <div ref={titleRef} className={s.titleBlock}>
          <h1 id="th-title" className={s.title}>
            {[t("titleLine1"), t("titleLine2")].map((line) => (
              <span key={line} className={s.titleLine}>
                <span className={s.titleFill}>{line}</span>
                <span className={s.titleStroke} aria-hidden>
                  {line}
                </span>
                <span className={s.pen} aria-hidden />
              </span>
            ))}
          </h1>
          <div data-at="0.7">
            <p className={`${s.lead} ${s.subtitle}`}>{t("subtitle", { min: minKm, max: maxKm })}</p>
            <div className={s.ctaRow}>
              <a href="#zasieg" className={s.btnPrimary}>
                {t("ctaSpools")}
              </a>
              <a href="#jak-to-dziala" className={s.btn}>
                {t("ctaHow")}
                <ArrowDown className="size-4" strokeWidth={1.5} aria-hidden />
              </a>
            </div>
          </div>
        </div>

        <div className={s.s0}>
          <span className={s.point} aria-hidden />
          <div className={s.s0Text}>
            <p className={s.s0Line}>{t("line1")}</p>
            <p className={s.s0Line2}>{t("line2")}</p>
            <p className={s.scrollCue} aria-hidden>
              {t("scroll")}
              <ArrowDown className="size-4" strokeWidth={1.5} />
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ---------------- Analogue noise (scene 0) ---------------- */

const NOISE_FPS = 12;

function drawNoise(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  time: number,
  ptr: { x: number; y: number; inside: boolean },
  collapse: number,
  st: { buf: HTMLCanvasElement | null },
) {
  const scale = 3;
  const bw = Math.ceil(w / scale);
  const bh = Math.ceil(h / scale);
  let buf = st.buf;
  if (!buf) buf = st.buf = document.createElement("canvas");
  if (buf.width !== bw || buf.height !== bh) {
    buf.width = bw;
    buf.height = bh;
  }
  const bctx = buf.getContext("2d");
  if (!bctx) return;

  // Jerky 12 fps: a new noise frame only every 1/12 s.
  const frame = Math.floor(time / (1000 / NOISE_FPS));
  if ((buf as HTMLCanvasElement & { _f?: number })._f !== frame) {
    (buf as HTMLCanvasElement & { _f?: number })._f = frame;
    const img = bctx.createImageData(bw, bh);
    const d = img.data;
    let seed = (frame * 2654435761) >>> 0 || 1;
    const rnd = () => {
      seed ^= seed << 13;
      seed ^= seed >>> 17;
      seed ^= seed << 5;
      return (seed >>> 0) / 4294967296;
    };
    const px = ptr.inside ? ptr.x / scale : -1e4;
    const py = ptr.inside ? ptr.y / scale : -1e4;
    const r2 = (Math.min(bw, bh) * 0.32) ** 2;
    const roll = Math.floor(rnd() * bh);
    const band = Math.floor(rnd() * bh);
    for (let y = 0; y < bh; y++) {
      const ry = (y + roll) % bh;
      const bandBoost = Math.abs(ry - band) < 3 ? 70 : 0;
      const tear = rnd() < 0.04 ? Math.floor(rnd() * 12) : 0;
      for (let x = 0; x < bw; x++) {
        const dx = x - px;
        const dy = y - py;
        const near = Math.exp(-(dx * dx + dy * dy) / r2);
        const v = rnd();
        // Denser, harsher noise around the cursor.
        const base = (v * (0.62 + near * 0.6) + (v > 0.92 - near * 0.25 ? 0.35 : 0)) * 190 + bandBoost;
        const i = (y * bw + ((x + tear) % bw)) * 4;
        const shift = (v - 0.5) * 26;
        d[i] = base + shift;
        d[i + 1] = base;
        d[i + 2] = base - shift;
        d[i + 3] = 255;
      }
    }
    bctx.putImageData(img, 0, 0);
  }

  ctx.save();
  ctx.fillStyle = "#07080a";
  ctx.fillRect(0, 0, w, h);
  ctx.imageSmoothingEnabled = false;
  if (collapse > 0) {
    // Drains into the centre like water into a plughole.
    const c = easeIn(collapse);
    const R = Math.hypot(w, h) / 2;
    const r = Math.max(0.5, R * (1 - c));
    ctx.translate(w / 2, h / 2);
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.clip();
    ctx.rotate(c * 1.6);
    const k = 1 - c * 0.7;
    ctx.scale(k, k);
    ctx.globalAlpha = 1 - c * 0.3;
    ctx.drawImage(buf, -w / 2, -h / 2, w, h);
  } else {
    ctx.globalAlpha = 0.92;
    ctx.drawImage(buf, 0, 0, w, h);
  }
  ctx.restore();
}
