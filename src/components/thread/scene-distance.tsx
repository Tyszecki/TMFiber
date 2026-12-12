"use client";

import { useRef } from "react";
import { useFormatter, useTranslations } from "next-intl";
import {
  clamp,
  drawSpark,
  fitCanvas,
  rng,
  strokeThread,
  travelKm,
  useLoop,
  useOnScreen,
  useReducedMotion,
  useScrollScene,
  useSize,
} from "./engine";
import { setOdometer } from "./odometer";
import type { SpoolData } from "./thread-home";
import s from "./thread.module.css";

const STILL = 1;
const MARKERS = [1, 5, 10, 20] as const;
/** Map length in screens along the direction of travel. */
const SCREENS = 4;

type Hill = { u: number; v: number; r: number; n: number; a: number; b: number };

/**
 * Scene 5 (pinned, horizontal travel; vertical on portrait phones). A dark contour map seen from above:
 * the thread crosses hills, a river and a forest. Markers at 1 / 5 / 10 / 20 km with facts; at the end
 * the string "rings".
 */
export function SceneDistance({ spools }: { spools: SpoolData[] }) {
  const t = useTranslations("Home.thread.distance");
  const format = useFormatter();
  const reduced = useReducedMotion();
  const sectionRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const odoRef = useRef<HTMLSpanElement>(null);
  const srRef = useRef<HTMLSpanElement>(null);
  const msRefs = useRef<(HTMLElement | null)[]>([]);
  const size = useSize(stageRef);
  const onScreen = useOnScreen(sectionRef, "0px");
  const st = useRef({ p: 0, ring: -1, wasEnd: false, hills: null as Hill[] | null, key: "" });

  const kg = (km: number) => spools.find((x) => x.km === km)?.weightKg ?? null;
  const fmtKg = (v: number) => format.number(v, { maximumFractionDigits: 2 });
  const texts: Record<(typeof MARKERS)[number], string> = {
    1: t("m1"),
    5: kg(5) != null ? t("mWeight", { km: 5, kg: fmtKg(kg(5)!) }) : t("mShort", { km: 5 }),
    10: kg(10) != null ? t("mWeight", { km: 10, kg: fmtKg(kg(10)!) }) : t("mShort", { km: 10 }),
    20: t("m20"),
  };

  const draw = (time: number) => {
    const canvas = canvasRef.current;
    if (!canvas || !size.w) return;
    const ctx = fitCanvas(canvas, size.w, size.h);
    if (!ctx) return;
    const { w, h } = size;
    const k = st.current;
    const horizontal = w > h * 0.8;
    const span = horizontal ? w : h; // along travel
    const C = horizontal ? h : w; // across
    const L = span * SCREENS;
    const km = travelKm(k.p);
    const head = (km / 20) * L;
    const cam = head - span * (horizontal ? 0.5 : 0.34);
    const toS = (u: number, v: number): [number, number] => (horizontal ? [u - cam, v] : [v, u - cam]);

    // Map features are generated once per screen size.
    const key = `${w}x${h}`;
    if (k.key !== key || !k.hills) {
      k.key = key;
      const r = rng(21);
      k.hills = Array.from({ length: 34 }, () => ({
        u: -span * 0.5 + r() * (L + span),
        v: r() * C,
        r: C * (0.14 + r() * 0.3),
        n: 6 + Math.floor(r() * 5),
        a: r() * 6,
        b: r() * 6,
      }));
    }

    ctx.fillStyle = "#07080a";
    ctx.fillRect(0, 0, w, h);

    // Contours with a little parallax (higher rings move faster).
    for (const hill of k.hills) {
      if (Math.abs(hill.u - head) > span + hill.r) continue;
      for (let j = 0; j < hill.n; j++) {
        const rr = hill.r * (1 - j / hill.n);
        const par = (head - hill.u) * j * 0.012;
        ctx.strokeStyle = j % 4 === 0 ? "#2a3038" : "#181c21";
        ctx.lineWidth = 1;
        ctx.beginPath();
        for (let i = 0; i <= 48; i++) {
          const th = (i / 48) * Math.PI * 2;
          const rad = rr * (1 + 0.14 * Math.sin(3 * th + hill.a + j * 0.2) + 0.07 * Math.sin(5 * th + hill.b));
          const [x, y] = toS(hill.u + Math.cos(th) * rad - par, hill.v + Math.sin(th) * rad * 0.8);
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
    }

    // River across the route at ~8 km.
    const riverU = (8 / 20) * L;
    if (Math.abs(riverU - head) < span * 1.2) {
      for (const [off, color, width] of [
        [0, "#0d1217", 22],
        [-11, "#2c343d", 1],
        [11, "#2c343d", 1],
      ] as const) {
        ctx.strokeStyle = color;
        ctx.lineWidth = width;
        ctx.beginPath();
        for (let v = -40; v <= C + 40; v += 12) {
          const [x, y] = toS(riverU + Math.sin(v / 70) * 34 + Math.sin(v / 23) * 6 + off, v);
          if (v === -40) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
    }

    // Forest around 14 km: stippled.
    const forestU = (14 / 20) * L;
    if (Math.abs(forestU - head) < span * 1.3) {
      const r = rng(9);
      ctx.fillStyle = "#232a31";
      for (let i = 0; i < 900; i++) {
        const a = r() * Math.PI * 2;
        const d = Math.sqrt(r());
        const [x, y] = toS(forestU + Math.cos(a) * d * span * 0.32, C * 0.5 + Math.sin(a) * d * C * 0.42);
        ctx.beginPath();
        ctx.arc(x, y, 1 + r() * 1.4, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // The route (cross position along the way); it starts above the screen and comes down into the map.
    const base = (u: number) => C * 0.52 + C * 0.17 * Math.sin(u / (C * 0.9)) + C * 0.07 * Math.sin(u / (C * 0.37) + 1);
    const route = (u: number) => {
      const blend = clamp(u / (span * 0.35));
      const e = blend * blend * (3 - 2 * blend);
      return -40 * (1 - e) + base(u) * e;
    };

    // The string rings when the 20 km mark is reached.
    const atEnd = km >= 19.99;
    if (atEnd && !k.wasEnd) k.ring = time;
    k.wasEnd = atEnd;
    const ringAge = k.ring >= 0 ? time - k.ring : 1e9;
    const amp = reduced ? 0 : 7 * Math.exp(-ringAge / 650);

    const path = new Path2D();
    const from = Math.max(0, cam - 20);
    let first = true;
    for (let u = from; u <= head; u += 6) {
      const frac = (u - from) / Math.max(1, head - from);
      const vib = amp > 0.05 ? amp * Math.sin(Math.PI * frac) * Math.sin(ringAge * 0.05) : 0;
      const [x, y] = toS(u, route(u) + vib);
      if (first) path.moveTo(x, y);
      else path.lineTo(x, y);
      first = false;
    }
    const [hx, hy] = toS(head, route(head));
    if (!first) path.lineTo(hx, hy);
    strokeThread(ctx, path, 1.6);
    drawSpark(ctx, hx, hy, 2.6, 1);

    // Distance markers.
    const mono = getComputedStyle(canvas).getPropertyValue("--font-plex-mono").trim() || "ui-monospace";
    ctx.font = `500 11px ${mono}, monospace`;
    for (const m of MARKERS) {
      const u = (m / 20) * L;
      const [x, y] = toS(u, route(u));
      if (x < -60 || x > w + 60 || y < -60 || y > h + 60) continue;
      const passed = head >= u - 1;
      ctx.strokeStyle = passed ? "rgba(242,253,255,0.9)" : "#4a535e";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(x, y, 6, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(x, y - 8);
      ctx.lineTo(x, y - 30);
      ctx.stroke();
      ctx.fillStyle = passed ? "#e9ecef" : "#7a818a";
      ctx.fillText(`${m} KM`, x + 6, y - 22);
    }
  };

  useScrollScene(sectionRef, stageRef, (p) => {
    const q = reduced ? STILL : p;
    st.current.p = q;
    const km = travelKm(q);
    const text = km.toFixed(1);
    setOdometer(odoRef.current, text, s.drum);
    if (srRef.current) srRef.current.textContent = `${text} km`;
    MARKERS.forEach((m, i) => {
      const el = msRefs.current[i];
      if (!el || reduced) return;
      const next = MARKERS[i + 1] ?? 99;
      const on = km >= m - 0.05 && km < next - 0.05;
      el.style.opacity = on ? "1" : "0";
      el.style.visibility = on ? "visible" : "hidden";
    });
    if (reduced) draw(0);
  });
  useLoop(onScreen && !reduced, (time) => draw(time));

  return (
    <section
      ref={sectionRef}
      className={`${s.scene} ${s.distance}`}
      data-scene="distance"
      data-pin=""
      aria-labelledby="th-distance"
    >
      <div ref={stageRef} className={s.stage} data-stage="">
        <canvas ref={canvasRef} className={s.canvas} aria-hidden />
        <p className={s.sceneHead} aria-hidden>
          05 // {t("label")}
        </p>
        <div className={s.captions}>
          <div className={s.distanceBox}>
            <h2 id="th-distance" className="sr-only">
              {t("title")}
            </h2>
            <p className={s.distanceOdo} aria-hidden>
              <span ref={odoRef} className={s.odo}>
                0.0
              </span>
              <small>km</small>
            </p>
            <span ref={srRef} className="sr-only" />
            <ul className={s.milestones}>
              {MARKERS.map((m, i) => (
                <li
                  key={m}
                  ref={(el) => {
                    msRefs.current[i] = el;
                  }}
                >
                  <b>{t("marker", { km: m })}</b>
                  {texts[m]}
                </li>
              ))}
            </ul>
            <p className={s.finePrint}>{t("note")}</p>
          </div>
        </div>
      </div>
    </section>
  );
}
