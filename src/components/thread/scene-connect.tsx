"use client";

import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { BRAND_NAME } from "@/lib/brand";
import {
  drawSpark,
  easeInOut,
  easeOut,
  fitCanvas,
  lin,
  mix,
  revealOnFocus,
  rng,
  strokeThread,
  useLoop,
  useOnScreen,
  useReducedMotion,
  useScrollScene,
  useSize,
} from "./engine";
import s from "./thread.module.css";

type Particle = { tx: number; ty: number; sy: number; d: number };

/**
 * Scene 8. The thread comes down and plugs into the order button ("click": it lights up and briefly reads
 * "Connected"); a pulse runs back up the thread and its photons form the logo (they scatter again when
 * scrolling back up).
 */
export function SceneConnect() {
  const t = useTranslations("Home.thread.connect");
  const reduced = useReducedMotion();
  const sectionRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const btnRef = useRef<HTMLAnchorElement>(null);
  const logoRef = useRef<HTMLDivElement>(null);
  const size = useSize(stageRef);
  const onScreen = useOnScreen(sectionRef, "0px");
  const [connected, setConnected] = useState(false);
  const [flash, setFlash] = useState(false);
  const st = useRef({ p: 0, plugged: false, pulse: -1, parts: null as Particle[] | null, key: "" });

  useEffect(() => {
    if (!flash) return;
    const id = window.setTimeout(() => setFlash(false), 1300);
    return () => window.clearTimeout(id);
  }, [flash]);

  const draw = (time: number) => {
    const canvas = canvasRef.current;
    const stage = stageRef.current;
    const btn = btnRef.current;
    const logo = logoRef.current;
    if (!canvas || !stage || !btn || !logo || !size.w) return;
    const ctx = fitCanvas(canvas, size.w, size.h);
    if (!ctx) return;
    const { w, h } = size;
    const k = st.current;
    const p = k.p;
    ctx.clearRect(0, 0, w, h);

    const sr = stage.getBoundingClientRect();
    const br = btn.getBoundingClientRect();
    const lr = logo.getBoundingClientRect();
    const bx = br.left - sr.left + br.width / 2;
    const by = br.top - sr.top;

    // The thread descends into the button.
    const plug = easeInOut(lin(p, 0.02, 0.3));
    const end = mix(-10, by, plug);
    const path = new Path2D();
    path.moveTo(w / 2, 0);
    path.bezierCurveTo(w / 2, end * 0.55, bx, end * 0.45, bx, end);
    strokeThread(ctx, path, 1.6);
    if (plug < 1) drawSpark(ctx, bx, end, 2.5, 0.9);

    const plugged = plug >= 1;
    if (plugged !== k.plugged) {
      k.plugged = plugged;
      setConnected(plugged);
      if (plugged && !reduced) {
        setFlash(true);
        k.pulse = time;
      }
    }

    // A pulse runs back up the thread.
    if (k.pulse >= 0) {
      const a = (time - k.pulse) / 650;
      if (a >= 1) k.pulse = -1;
      else {
        const u = 1 - a;
        const x = mix(w / 2, bx, u * u * (3 - 2 * u));
        drawSpark(ctx, x, by * u, 3.5, 1);
      }
    }

    // Photons from the thread form the logo.
    const key = `${w}x${h}x${Math.round(lr.width)}`;
    if (k.key !== key || !k.parts) {
      k.key = key;
      k.parts = sampleLogo(lr.left - sr.left, lr.top - sr.top, lr.width, lr.height, by);
    }
    const form = lin(p, 0.34, 0.7);
    const settle = 1 - lin(p, 0.7, 0.8);
    if (form > 0 && settle > 0) {
      ctx.fillStyle = "#f2fdff";
      for (const pt of k.parts) {
        const a = easeOut(Math.min(1, Math.max(0, (form - pt.d * 0.4) / 0.6)));
        if (a <= 0) continue;
        const x = mix(w / 2, pt.tx, a);
        const y = mix(pt.sy, pt.ty, a);
        ctx.globalAlpha = (0.35 + a * 0.65) * settle;
        ctx.fillRect(x - 1, y - 1, 2, 2);
      }
      ctx.globalAlpha = 1;
    }
    logo.style.opacity = lin(p, 0.68, 0.76).toFixed(3);
  };

  useScrollScene(sectionRef, stageRef, (p) => {
    st.current.p = reduced ? 1 : p;
    const txt = stageRef.current;
    if (txt && !reduced) txt.style.setProperty("--say", lin(p, 0.45, 0.6).toFixed(3));
    if (reduced) draw(0);
  });
  useLoop(onScreen && !reduced, (time) => draw(time));

  return (
    <section ref={sectionRef} className={`${s.scene} ${s.connect}`} data-scene="connect" data-pin="" aria-labelledby="th-connect">
      <div
        ref={stageRef}
        className={s.stage}
        data-stage=""
        onFocus={(e) => revealOnFocus(sectionRef.current, stageRef.current, e.target)}
      >
        <canvas ref={canvasRef} className={s.canvas} aria-hidden />
        <div className={s.connectCol}>
          <div ref={logoRef} className={s.connectLogo} aria-hidden>
            {BRAND_NAME}
          </div>
          <div className={`${s.occlude} ${s.connectText}`}>
            <h2 id="th-connect" className={s.h2}>
              {t("title")}
            </h2>
            <p className={`${s.lead} mt-3 ${s.muted}`}>{t("text")}</p>
          </div>
          <div className={s.connectCtas} data-at="0.32">
            <Link
              ref={btnRef}
              href="/shop"
              className={`${s.btnPrimary} ${s.plugBtn}`}
              data-connected={connected ? "" : undefined}
            >
              <span className={s.plugLabel} data-flash={flash ? "" : undefined}>
                <span>{t("order")}</span>
                <span aria-hidden>{t("connected")}</span>
              </span>
            </Link>
            <div className={s.connectLinks}>
              <Link href="/wholesale" className={s.btn}>
                {t("wholesale")}
              </Link>
              <Link href="/contact" className={s.btn}>
                {t("contact")}
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/** Points of the logo lettering (rendered once on an offscreen canvas), with start positions on the thread. */
function sampleLogo(x: number, y: number, w: number, h: number, threadEnd: number): Particle[] {
  const c = document.createElement("canvas");
  const cw = Math.max(1, Math.round(w));
  const ch = Math.max(1, Math.round(h));
  c.width = cw;
  c.height = ch;
  const ctx = c.getContext("2d", { willReadFrequently: true });
  if (!ctx) return [];
  const family = getComputedStyle(document.documentElement).getPropertyValue("--font-inter-tight").trim() || "sans-serif";
  let size = ch * 0.9;
  ctx.font = `600 ${size}px ${family}, sans-serif`;
  const measured = ctx.measureText(BRAND_NAME).width;
  if (measured > cw * 0.98) size *= (cw * 0.98) / measured;
  ctx.font = `600 ${size}px ${family}, sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#fff";
  ctx.fillText(BRAND_NAME, cw / 2, ch / 2);
  const data = ctx.getImageData(0, 0, cw, ch).data;
  const step = cw > 500 ? 4 : 3;
  const r = rng(13);
  const out: Particle[] = [];
  for (let yy = 0; yy < ch; yy += step) {
    for (let xx = 0; xx < cw; xx += step) {
      if (data[(yy * cw + xx) * 4 + 3] > 128) out.push({ tx: x + xx, ty: y + yy, sy: r() * Math.max(10, threadEnd), d: r() });
    }
  }
  return out;
}
