"use client";

import { useRef } from "react";
import { useTranslations } from "next-intl";
import {
  easeInOut,
  fitCanvas,
  jamLevel,
  lin,
  rng,
  setCaptions,
  strokeThread,
  useLoop,
  useOnScreen,
  usePointer,
  useReducedMotion,
  useScrollScene,
  useSize,
} from "./engine";
import s from "./thread.module.css";

const STILL = 0.8;
const LOW = 4; // the radio picture is processed at 1/4 resolution (it is falling apart anyway)

type Wave = { x: number; y: number; t0: number };

/**
 * Scene 3. The same FPV shot twice: left over radio, right over fibre. Scrolling raises the jamming level:
 * the radio picture gets grain, bars, RGB shift, frozen frames and finally NO SIGNAL; the right half stays clean.
 * The cursor (or finger) is a jammer too. At the end the radio half crumbles and the fibre half takes over.
 */
export function SceneJam() {
  const t = useTranslations("Home.thread.jam");
  const reduced = useReducedMotion();
  const sectionRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const capRefs = useRef<(HTMLElement | null)[]>([]);
  const meterRef = useRef<HTMLElement>(null);
  const noSigRef = useRef<HTMLParagraphElement>(null);
  const size = useSize(stageRef);
  const pointer = usePointer(stageRef);
  const onScreen = useOnScreen(sectionRef, "0px");
  const st = useRef({
    p: 0,
    shot: null as HTMLCanvasElement | null,
    low: null as HTMLCanvasElement | null,
    frame: -1,
    frozen: 0,
    waves: [] as Wave[],
    lastWave: 0,
  });

  const draw = (time: number) => {
    const canvas = canvasRef.current;
    if (!canvas || !size.w) return;
    const ctx = fitCanvas(canvas, size.w, size.h, 1.5);
    if (!ctx) return;
    const { w, h } = size;
    const k = st.current;
    const p = k.p;
    const J = jamLevel(p);
    const half = Math.round(w / 2);
    const exit = easeInOut(lin(p, 0.84, 0.97));

    // The clean shot (one half wide), rendered once per frame and shown on both sides.
    if (!k.shot) k.shot = document.createElement("canvas");
    const shot = k.shot;
    const sctx = fitCanvas(shot, half, h, 1);
    if (!sctx) return;
    drawFpv(sctx, half, h, reduced ? 4000 : time);

    ctx.fillStyle = "#07080a";
    ctx.fillRect(0, 0, w, h);

    // Right half: fibre – always clean. It expands over the whole screen at the end.
    const rx = Math.round(half * (1 - exit));
    ctx.save();
    ctx.beginPath();
    ctx.rect(rx, 0, w - rx, h);
    ctx.clip();
    if (exit <= 0) ctx.drawImage(shot, half, 0, half, h);
    else {
      // Wider than one half: the shot zooms to cover the growing area.
      const sc = (w - rx) / half;
      ctx.drawImage(shot, rx, (h - h * sc) / 2, half * sc, h * sc);
    }
    ctx.restore();

    // Left half: radio – degraded at 12 fps from a low-resolution copy.
    const lw = Math.ceil(half / LOW);
    const lh = Math.ceil(h / LOW);
    if (!k.low) k.low = document.createElement("canvas");
    const low = k.low;
    if (low.width !== lw || low.height !== lh) {
      low.width = lw;
      low.height = lh;
    }
    const lctx = low.getContext("2d", { willReadFrequently: true });
    if (!lctx) return;
    const frame = Math.floor(time / 83);
    if (frame !== k.frame) {
      k.frame = frame;
      if (k.frozen > 0) k.frozen--;
      else {
        degrade(lctx, shot, lw, lh, J, frame);
        if (J > 0.55 && Math.random() < (J - 0.5) * 0.5) k.frozen = 3 + Math.floor(Math.random() * 8);
      }
    }
    if (exit <= 0) {
      ctx.save();
      ctx.imageSmoothingEnabled = J < 0.2;
      ctx.drawImage(low, 0, 0, half, h);
      ctx.restore();
    } else {
      // Crumbles like sand.
      const cell = 4;
      const rand = rng(11);
      for (let y = 0; y < lh; y += cell) {
        for (let x = 0; x < lw; x += cell) {
          const r = rand();
          const delay = (x / lw) * 0.35 + r * 0.25;
          const e = Math.max(0, (exit - delay) / (1 - delay));
          if (e >= 1) continue;
          const dx = x * LOW - e * (40 + r * 120);
          const dy = y * LOW + e * e * h * (0.4 + r * 0.6);
          ctx.globalAlpha = 1 - e;
          ctx.drawImage(low, x, y, cell, cell, dx, dy, cell * LOW, cell * LOW);
        }
      }
      ctx.globalAlpha = 1;
    }

    // Cursor / finger: concentric interference waves over everything except the fibre half.
    const ptr = pointer.current;
    if (!reduced && ptr.inside && time - k.lastWave > 140 && time - ptr.moved < 200) {
      k.waves.push({ x: ptr.x, y: ptr.y, t0: time });
      k.lastWave = time;
    }
    k.waves = k.waves.filter((wv) => time - wv.t0 < 1400);
    if (k.waves.length) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, rx, h);
      ctx.clip();
      const rand = rng(frame);
      for (const wv of k.waves) {
        const age = (time - wv.t0) / 1400;
        const radius = 12 + age * Math.min(w, h) * 0.45;
        ctx.strokeStyle = `rgba(200,205,210,${(1 - age) * 0.5})`;
        ctx.lineWidth = 2;
        for (let a = 0; a < Math.PI * 2; a += 0.22) {
          if (rand() < 0.35) continue;
          ctx.beginPath();
          ctx.arc(wv.x, wv.y, radius + (rand() - 0.5) * 6, a, a + 0.16);
          ctx.stroke();
        }
      }
      ctx.restore();
    }
    const jamming = time - ptr.moved < 300 && ptr.inside && ptr.x < rx;
    if (stageRef.current) {
      if (jamming || (J > 0.5 && exit === 0)) stageRef.current.dataset.jamming = "";
      else delete stageRef.current.dataset.jamming;
    }

    // The thread is the border between the two worlds.
    const path = new Path2D();
    path.moveTo(w / 2, 0);
    path.lineTo(w / 2, h);
    strokeThread(ctx, path, 1.6);
  };

  useScrollScene(sectionRef, stageRef, (p) => {
    const q = reduced ? STILL : p;
    st.current.p = q;
    const J = jamLevel(q);
    if (meterRef.current) meterRef.current.textContent = `${Math.round(J * 100)}%`;
    stageRef.current?.style.setProperty("--jam", J.toFixed(3));
    stageRef.current?.style.setProperty("--exit", lin(q, 0.84, 0.95).toFixed(3));
    if (noSigRef.current) noSigRef.current.style.opacity = (lin(J, 0.86, 0.95) * (1 - lin(q, 0.84, 0.88))).toFixed(3);
    setCaptions(capRefs.current, q, reduced ? [[-1, 2], [-1, 2]] : [[-1, 0.44], [0.5, 2]]);
    if (reduced) draw(4000);
  });
  useLoop(onScreen && !reduced, (time) => draw(time));

  return (
    <section ref={sectionRef} className={`${s.scene} ${s.jam}`} data-scene="jam" data-pin="" aria-labelledby="th-jam">
      <div ref={stageRef} className={s.stage} data-stage="">
        <canvas ref={canvasRef} className={s.canvas} aria-hidden />
        <div className={s.jamTags} aria-hidden>
          <span>{t("radio")}</span>
          <span className={s.jamMeter}>
            {t("level")} <b ref={meterRef}>0%</b>
          </span>
          <span>{t("fibre")}</span>
        </div>
        <p ref={noSigRef} className={s.noSignal} aria-hidden>
          {t("noSignal")}
        </p>
        <div className={s.captions}>
          <div
            data-cap=""
            ref={(el) => {
              capRefs.current[0] = el;
            }}
          >
            <h2 id="th-jam" className={`${s.display} ${s.jitter}`}>
              {t("title")}
            </h2>
            <p className={`${s.small} mt-3`}>{t("hint")}</p>
          </div>
          <p
            data-cap=""
            ref={(el) => {
              capRefs.current[1] = el;
            }}
            className={s.display}
          >
            {t("result")}
          </p>
        </div>
      </div>
    </section>
  );
}

/* ---------------- The FPV shot: forest at dawn, flying forward ---------------- */

const TREES = (() => {
  const r = rng(3);
  return Array.from({ length: 90 }, () => ({ x: r() * 2 - 1, h: 0.04 + r() * 0.07, w: 0.012 + r() * 0.014, row: r() }));
})();
const RIDGE = (() => {
  const r = rng(5);
  return Array.from({ length: 24 }, () => r());
})();

function drawFpv(c: CanvasRenderingContext2D, w: number, h: number, t: number) {
  const bank = Math.sin(t * 0.00031) * 0.04;
  const bob = Math.sin(t * 0.0011) * h * 0.006;
  const hy = h * 0.44 + bob;
  const W = Math.max(w, h) * 1.8;
  c.save();
  c.translate(w / 2, hy);
  c.rotate(bank);

  // Dawn sky (muted: the only light in the radio world).
  const sky = c.createLinearGradient(0, -h * 0.7, 0, 0);
  sky.addColorStop(0, "#0a0e14");
  sky.addColorStop(0.65, "#2a2f36");
  sky.addColorStop(1, "#6e655c");
  c.fillStyle = sky;
  c.fillRect(-W / 2, -h, W, h);
  const sun = c.createRadialGradient(-w * 0.22, -h * 0.01, 0, -w * 0.22, -h * 0.01, h * 0.4);
  sun.addColorStop(0, "rgba(255,226,190,0.45)");
  sun.addColorStop(1, "rgba(255,226,190,0)");
  c.fillStyle = sun;
  c.fillRect(-W / 2, -h, W, h * 1.1);

  // Far ridge.
  c.fillStyle = "#1c2227";
  c.beginPath();
  c.moveTo(-W / 2, 0);
  RIDGE.forEach((v, i) => c.lineTo(-W / 2 + (i / (RIDGE.length - 1)) * W, -h * (0.03 + v * 0.05)));
  c.lineTo(W / 2, h);
  c.lineTo(-W / 2, h);
  c.fill();

  // Ground with furrows rushing towards the camera.
  c.fillStyle = "#0e1113";
  c.fillRect(-W / 2, h * 0.015, W, h);
  c.strokeStyle = "rgba(110,101,92,0.22)";
  c.lineWidth = 1;
  const speed = t * 0.0009;
  for (let i = 0; i < 16; i++) {
    const z = ((i - speed) % 16 + 16) % 16 + 0.6;
    const y = h * 0.015 + (h * 0.5) / z;
    if (y > h) continue;
    c.globalAlpha = Math.min(1, 1.6 / z);
    c.beginPath();
    c.moveTo(-W / 2, y);
    c.lineTo(W / 2, y);
    c.stroke();
  }
  c.globalAlpha = 1;
  for (let i = -8; i <= 8; i++) {
    c.beginPath();
    c.moveTo(i * w * 0.02, h * 0.015);
    c.lineTo(i * w * 0.5, h);
    c.stroke();
  }

  // Tree line on the horizon, drifting slowly sideways (we are flying past).
  c.fillStyle = "#0b0e10";
  const drift = (t * 0.000018) % 2;
  for (const tr of TREES) {
    let x = tr.x - drift;
    if (x < -1) x += 2;
    const px = x * W * 0.5;
    const base = h * (0.02 + tr.row * 0.012);
    const th = tr.h * h;
    const tw = tr.w * W * 0.5;
    c.beginPath();
    c.moveTo(px - tw, base);
    c.lineTo(px, base - th);
    c.lineTo(px + tw, base);
    c.fill();
  }
  c.restore();
}

/** Radio picture at jamming level J: grain → bars → RGB shift → (frozen frames, outside) → no signal. */
function degrade(lctx: CanvasRenderingContext2D, shot: HTMLCanvasElement, lw: number, lh: number, J: number, frame: number) {
  lctx.imageSmoothingEnabled = true;
  lctx.drawImage(shot, 0, 0, lw, lh);
  const img = lctx.getImageData(0, 0, lw, lh);
  const src = img.data;
  const out = new Uint8ClampedArray(src.length);
  const r = rng(frame * 7 + 1);
  const grain = 18 + J * 150;
  const bars = lin(J, 0.25, 0.6);
  const rgb = Math.round(lin(J, 0.4, 0.8) * 6);
  const dead = lin(J, 0.84, 0.97);
  for (let y = 0; y < lh; y++) {
    const shift = bars > 0 && r() < bars * 0.35 ? Math.round((r() - 0.5) * bars * 40) : 0;
    const band = bars > 0 && r() < bars * 0.08 ? (r() - 0.3) * 120 : 0;
    for (let x = 0; x < lw; x++) {
      const sx = Math.min(lw - 1, Math.max(0, x + shift));
      const i = (y * lw + x) * 4;
      const at = (xx: number) => (y * lw + Math.min(lw - 1, Math.max(0, xx))) * 4;
      const n = (r() - 0.5) * grain;
      let R = src[at(sx + rgb)] + n + band;
      let G = src[at(sx) + 1] + n + band;
      let B = src[at(sx - rgb) + 2] + n + band;
      if (dead > 0) {
        // NO SIGNAL: dark grey snow.
        const snow = r() * 90;
        R = R * (1 - dead) + (20 + snow) * dead;
        G = G * (1 - dead) + (22 + snow) * dead;
        B = B * (1 - dead) + (25 + snow) * dead;
      }
      out[i] = R;
      out[i + 1] = G;
      out[i + 2] = B;
      out[i + 3] = 255;
    }
  }
  img.data.set(out);
  lctx.putImageData(img, 0, 0);
}
