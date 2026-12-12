"use client";

import { useRef } from "react";
import { useTranslations } from "next-intl";
import {
  COLORS,
  easeIn,
  easeInOut,
  easeOut,
  fitCanvas,
  lin,
  mix,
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

/** Ring radii in µm (coating 250 µm from the product card; cladding 125 µm per ITU-T G.657; core ≈ 9 µm typical). */
const RINGS = [
  { key: "coating", um: 250 },
  { key: "cladding", um: 125 },
  { key: "core", um: 9 },
] as const;
const HAIR_UM = 70;

/** Still frame for reduced motion: rings with labels and the hair for scale. */
const STILL = 0.56;

/**
 * Scene 2. The thread thickens until it fills the screen and turns face-on: coating, cladding, core
 * (true proportions), a human hair for scale; then the camera dives into the core where light zig-zags
 * between the walls and nothing from outside gets in.
 */
export function SceneFibre() {
  const t = useTranslations("Home.thread.fibre");
  const reduced = useReducedMotion();
  const sectionRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const labelRefs = useRef<(HTMLElement | null)[]>([]);
  const capRefs = useRef<(HTMLElement | null)[]>([]);
  const size = useSize(stageRef);
  const pointer = usePointer(stageRef);
  const onScreen = useOnScreen(sectionRef, "0px");
  const st = useRef({ p: 0, lastP: 0, speed: 0, phase: 0, hover: -1 });

  const draw = (time: number, dt: number) => {
    const canvas = canvasRef.current;
    if (!canvas || !size.w) return;
    const ctx = fitCanvas(canvas, size.w, size.h);
    if (!ctx) return;
    const { w, h } = size;
    const p = st.current.p;
    const cx = w / 2;
    const cy = h * 0.46;
    ctx.clearRect(0, 0, w, h);

    // Scroll speed drives the pulses in the core.
    const dp = Math.abs(p - st.current.lastP);
    st.current.lastP = p;
    st.current.speed = mix(st.current.speed, dp * 60, 0.15);
    st.current.phase += (dt / 1000) * (0.35 + st.current.speed * 8);

    const R = Math.min(w * 0.4, h * 0.34);

    // Phase A: the line thickens (rx) and turns face-on (ry from very tall to round).
    const grow = easeOut(lin(p, 0.0, 0.12));
    const turn = easeInOut(lin(p, 0.06, 0.22));
    // Phase C: zoom into the core, then turn 90° to look along it (side view).
    const zoom = easeIn(lin(p, 0.62, 0.72));
    const side = easeInOut(lin(p, 0.7, 0.8));
    const coreTarget = h * 0.16;
    const z = mix(1, coreTarget / (R * (RINGS[2].um / 250)), zoom);

    const threadAlpha = 1 - lin(p, 0.02, 0.1);
    if (threadAlpha > 0) {
      const path = new Path2D();
      path.moveTo(cx, 0);
      path.lineTo(cx, h);
      strokeThread(ctx, path, 1.6, threadAlpha);
    }

    // Hover: which ring is under the pointer (face-on view only).
    let hover = -1;
    const ptr = pointer.current;
    if (ptr.inside && p > 0.22 && p < 0.62) {
      const d = Math.hypot(ptr.x - cx, ptr.y - cy) / R;
      hover = d <= RINGS[2].um / 250 + 0.03 ? 2 : d <= 0.5 ? 1 : d <= 1 ? 0 : -1;
    }
    if (hover !== st.current.hover) {
      st.current.hover = hover;
      labelRefs.current.forEach((el, i) => {
        if (!el) return;
        if (i === hover) el.dataset.active = "";
        else delete el.dataset.active;
      });
    }

    if (grow > 0) {
      RINGS.forEach((ring, i) => {
        const r = R * (ring.um / 250) * z;
        const rx = mix(1, r, grow) * mix(1, w * 2.2 / Math.max(r, 1), side);
        const ry = mix(h * 0.9, r, turn);
        ctx.beginPath();
        ctx.ellipse(cx, cy, Math.max(0.5, rx), Math.max(0.5, ry), 0, 0, Math.PI * 2);
        if (i === 2) {
          const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, Math.max(rx, ry));
          g.addColorStop(0, `rgba(242,253,255,${mix(0.95, 0.1, side)})`);
          g.addColorStop(1, `rgba(${COLORS.glow},${mix(0.75, 0.06, side)})`);
          ctx.fillStyle = g;
          ctx.fill();
          ctx.save();
          ctx.shadowColor = `rgba(${COLORS.glow},0.8)`;
          ctx.shadowBlur = 18;
          ctx.strokeStyle = `rgba(242,253,255,${hover === 2 ? 1 : 0.8})`;
          ctx.lineWidth = 1.2;
          ctx.stroke();
          ctx.restore();
        } else {
          ctx.fillStyle = i === 0 ? "#101318" : "#161b21";
          ctx.fill();
          ctx.strokeStyle = hover === i ? "rgba(242,253,255,0.9)" : "#3a434d";
          ctx.lineWidth = hover === i ? 1.5 : 1;
          ctx.stroke();
        }
      });
    }

    // Leader lines and label positions (face-on view).
    const labelsOn = p > 0.22 && p < 0.66;
    RINGS.forEach((ring, i) => {
      const el = labelRefs.current[i];
      if (!el) return;
      const o = labelsOn ? lin(p, 0.26 + i * 0.07, 0.3 + i * 0.07) * (1 - lin(p, 0.6, 0.64)) : 0;
      el.style.opacity = o.toFixed(3);
      if (o <= 0) return;
      const r = R * (ring.um / 250);
      const a = -Math.PI / 5 + i * 0.32;
      const ax = cx + Math.cos(a) * r;
      const ay = cy + Math.sin(a) * r;
      const lx = Math.min(w - 170, cx + R + 28);
      const ly = cy - R * 0.55 + i * 58;
      ctx.save();
      ctx.globalAlpha = o;
      ctx.strokeStyle = `rgba(${COLORS.glow},0.65)`;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(ax, ay);
      ctx.lineTo(lx - 10, ly + 16);
      ctx.lineTo(lx, ly + 16);
      ctx.stroke();
      ctx.fillStyle = COLORS.core;
      ctx.beginPath();
      ctx.arc(ax, ay, 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      el.style.transform = `translate(${lx.toFixed(0)}px, ${ly.toFixed(0)}px)`;
    });

    // A human hair for scale.
    const hair = lin(p, 0.46, 0.52) * (1 - lin(p, 0.6, 0.64));
    const hairEl = labelRefs.current[3];
    if (hairEl) hairEl.style.opacity = hair.toFixed(3);
    if (hair > 0) {
      const hw = R * (HAIR_UM / 250);
      ctx.save();
      ctx.globalAlpha = hair;
      ctx.fillStyle = "rgba(138,145,153,0.16)";
      ctx.strokeStyle = "rgba(170,176,184,0.7)";
      ctx.setLineDash([4, 4]);
      const hx = cx - hw;
      ctx.beginPath();
      ctx.moveTo(hx, 0);
      ctx.bezierCurveTo(hx + 20, h * 0.35, hx - 16, h * 0.65, hx + 6, h);
      ctx.lineTo(hx + 6 + hw * 2, h);
      ctx.bezierCurveTo(hx - 16 + hw * 2, h * 0.65, hx + 20 + hw * 2, h * 0.35, hx + hw * 2, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
      if (hairEl) hairEl.style.transform = `translate(${Math.max(8, cx - hw - 150).toFixed(0)}px, ${(cy + R * 0.7).toFixed(0)}px)`;
    }

    // Phase C: light zig-zags inside the core; noise from outside bounces off the cladding.
    const tunnel = lin(p, 0.76, 0.82);
    if (tunnel > 0) {
      const top = cy - coreTarget;
      const bottom = cy + coreTarget;
      const seg = coreTarget * 1.6;
      ctx.save();
      ctx.globalAlpha = tunnel;
      const off = (st.current.phase * seg * 2) % (seg * 2);
      const path = new Path2D();
      let x = -seg * 2 + off;
      let up = true;
      path.moveTo(x, bottom - 2);
      while (x < w + seg) {
        x += seg;
        path.lineTo(x, up ? top + 2 : bottom - 2);
        up = !up;
      }
      strokeThread(ctx, path, 1.4, tunnel);

      const rand = rng(7);
      for (let i = 0; i < 70; i++) {
        const bx = rand() * w;
        const lane = rand() < 0.5 ? -1 : 1;
        const speed = 0.4 + rand() * 0.6;
        const ph = (st.current.phase * speed * 0.4 + rand()) % 1;
        // Specks fly towards the core and bounce back at the cladding boundary.
        const dist = Math.abs(1 - ph * 2);
        const y = cy + lane * (coreTarget + 6 + dist * (h * 0.5 - coreTarget));
        ctx.fillStyle = `rgba(150,156,163,${0.25 + rand() * 0.35})`;
        ctx.fillRect(bx + Math.sin(ph * 6 + i) * 6, y, 2, 2);
      }
      ctx.restore();
    }
  };

  useScrollScene(sectionRef, stageRef, (p) => {
    const q = reduced ? STILL : p;
    st.current.p = q;
    setCaptions(capRefs.current, q, reduced ? [[-1, 2], [-1, 2], [-1, 2]] : [[0.5, 0.66], [0.78, 0.9], [0.9, 2]]);
    if (reduced) draw(0, 16);
  });
  useLoop(onScreen && !reduced, (time, dt) => draw(time, dt));

  return (
    <section
      ref={sectionRef}
      id="jak-to-dziala"
      className={`${s.scene} ${s.fibre}`}
      data-scene="fibre"
      data-pin=""
      aria-labelledby="th-fibre"
    >
      <div ref={stageRef} className={s.stage} data-stage="">
        <canvas ref={canvasRef} className={s.canvas} aria-hidden />
        <h2 id="th-fibre" className={s.sceneHead}>
          <span aria-hidden>02 // </span>
          {t("label")}
        </h2>
        <ul aria-label={t("ringsLabel")}>
          {RINGS.map((ring, i) => (
            <li
              key={ring.key}
              ref={(el) => {
                labelRefs.current[i] = el;
              }}
              className={s.ringLabel}
            >
              <b>{t(ring.key)}</b>
              {t(`${ring.key}Size`)}
            </li>
          ))}
          <li
            ref={(el) => {
              labelRefs.current[3] = el;
            }}
            className={s.ringLabel}
          >
            <b>{t("hair")}</b>
            {t("hairSize")}
          </li>
        </ul>
        <div className={s.captions}>
          {(["text1", "text2", "text3"] as const).map((k, i) => (
            <p
              key={k}
              data-cap=""
              ref={(el) => {
                capRefs.current[i] = el;
              }}
              className={s.display}
            >
              {t(k)}
            </p>
          ))}
        </div>
      </div>
    </section>
  );
}

