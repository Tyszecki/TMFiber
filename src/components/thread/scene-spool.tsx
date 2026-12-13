"use client";

import { useRef } from "react";
import { useFormatter, useTranslations } from "next-intl";
import {
  COLORS,
  clamp,
  drawSpark,
  easeInOut,
  easeOut,
  fitCanvas,
  lin,
  mix,
  revealOnFocus,
  setCaptions,
  strokeThread,
  useLoop,
  useOnScreen,
  usePointer,
  useReducedMotion,
  useScrollScene,
  useSize,
} from "./engine";
import type { SpoolData } from "./thread-home";
import s from "./thread.module.css";

const STILL = 0.9;
const E = 0.26; // squash of ellipses (3/4 view)
const PARTS = ["housing", "winding", "nozzle", "connector"] as const;
type Part = (typeof PARTS)[number];

const easeOutBack = (t: number) => {
  const c = 1.6;
  return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2);
};

/**
 * Scene 4 (pinned). The thread winds onto the bobbin layer by layer, then the housing, the nozzle and
 * the connector fly in and snap into place (exploded view); key parameters appear on glowing leader lines
 * and the spool turns with a spark running along the winding. Hovering a part pulls it out and names it.
 */
export function SceneSpool({ spool }: { spool: SpoolData | null }) {
  const t = useTranslations("Home.thread.spool");
  const format = useFormatter();
  const reduced = useReducedMotion();
  const sectionRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const paramRefs = useRef<(HTMLElement | null)[]>([]);
  const capRefs = useRef<(HTMLElement | null)[]>([]);
  const tipRef = useRef<HTMLParagraphElement>(null);
  const size = useSize(stageRef);
  const pointer = usePointer(stageRef);
  const onScreen = useOnScreen(sectionRef, "0px");
  const st = useRef({ p: 0, head: 0, hover: null as Part | null, pull: { housing: 0, winding: 0, nozzle: 0, connector: 0 } });
  const km = spool?.km ?? 20;

  type ParamKey = "length" | "weight" | "fibre" | "connectors";
  const params = [
    { key: "length" as ParamKey, value: t("lengthValue", { km }) },
    spool?.weightKg != null
      ? { key: "weight" as ParamKey, value: t("weightValue", { kg: format.number(spool.weightKg, { maximumFractionDigits: 2 }) }) }
      : null,
    { key: "fibre" as ParamKey, value: t("fibreValue") },
    { key: "connectors" as ParamKey, value: t("connectorsValue") },
  ].filter((x): x is { key: ParamKey; value: string } => !!x);

  const draw = (dt = 0) => {
    const canvas = canvasRef.current;
    if (!canvas || !size.w) return;
    const ctx = fitCanvas(canvas, size.w, size.h);
    if (!ctx) return;
    const { w, h } = size;
    const k = st.current;
    const p = k.p;
    const mobile = w < 720;
    ctx.clearRect(0, 0, w, h);

    // Proportions of the 20 km housing (Ø147 × 276 mm) or the featured spool.
    const ratio = spool?.diameterMm && spool?.heightMm ? spool.diameterMm / spool.heightMm : 147 / 276;
    const H = Math.min(h * (mobile ? 0.36 : 0.6), (w * 0.8) / ratio);
    const W = H * ratio;
    const cx = w / 2;
    const cy = h * (mobile ? 0.3 : 0.47);
    const top = cy - H / 2;
    const bottom = cy + H / 2;
    const rx = W / 2;

    const wind = easeOut(lin(p, 0.02, 0.38));
    const aHousing = lin(p, 0.38, 0.5);
    const aNozzle = lin(p, 0.44, 0.54);
    const aConn = lin(p, 0.48, 0.58);
    const spin = lin(p, 0.7, 1);

    // Hover: pull the part out a little.
    const ptr = pointer.current;
    let hover: Part | null = null;
    if (ptr.inside && p > 0.58) {
      const { x, y } = ptr;
      if (Math.abs(x - cx) < W * 0.12 && y > top - H * 0.14 && y < top + 4) hover = "nozzle";
      else if (Math.abs(x - (cx + rx * 0.55)) < W * 0.2 && y > bottom && y < bottom + H * 0.14) hover = "connector";
      else if (Math.abs(x - cx) < rx * 0.62 && y > top + H * 0.12 && y < bottom - H * 0.1) hover = "winding";
      else if (Math.abs(x - cx) < rx && y > top - rx * E && y < bottom + rx * E) hover = "housing";
    }
    if (hover !== k.hover) {
      k.hover = hover;
      const tip = tipRef.current;
      if (tip) {
        tip.textContent = hover ? t(`part.${hover}`) : "";
        tip.style.opacity = hover ? "1" : "0";
      }
    }
    if (hover && tipRef.current) tipRef.current.style.transform = `translate(${ptr.x + 14}px, ${ptr.y - 30}px)`;
    for (const part of PARTS) k.pull[part] = mix(k.pull[part], hover === part ? 1 : 0, 0.18);

    // ---- winding (pack of fibre on the bobbin)
    const rb = rx * 0.22;
    const rp = rx * 0.78;
    const r = mix(rb, rp, wind);
    const pTop = top + H * 0.12;
    const pBot = bottom - H * 0.1;
    const wx = cx - k.pull.winding * 0;
    // Flanges.
    ctx.strokeStyle = "#39414b";
    ctx.lineWidth = 1;
    for (const fy of [pTop - 3, pBot + 3]) {
      ctx.beginPath();
      ctx.ellipse(wx, fy, rp * 1.04, rp * 1.04 * E, 0, 0, Math.PI * 2);
      ctx.fillStyle = "#0f1216";
      ctx.fill();
      ctx.stroke();
    }
    // Pack body.
    const body = ctx.createLinearGradient(wx - r, 0, wx + r, 0);
    body.addColorStop(0, "#0d1014");
    body.addColorStop(0.45, "#252c34");
    body.addColorStop(1, "#0d1014");
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.rect(wx - r, pTop, r * 2, pBot - pTop);
    ctx.fill();
    // Helix lines (move while winding and while turning).
    const helixPhase = (wind * 60 + spin * 18) % 1;
    const gap = 4;
    ctx.lineWidth = 1;
    for (let y = pTop + helixPhase * gap; y < pBot; y += gap) {
      ctx.strokeStyle = `rgba(${COLORS.glow},${0.07 + 0.08 * wind + (hover === "winding" ? 0.12 : 0)})`;
      ctx.beginPath();
      ctx.ellipse(wx, y, r, r * E, 0, 0, Math.PI);
      ctx.stroke();
    }
    ctx.fillStyle = "#1a2027";
    ctx.beginPath();
    ctx.ellipse(wx, pTop, r, r * E, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#07080a";
    ctx.beginPath();
    ctx.ellipse(wx, pTop, rb * 0.7, rb * 0.7 * E, 0, 0, Math.PI * 2);
    ctx.fill();

    // Light running through the wound fibre: a soft cyan glow on every turn plus pulses that travel
    // along the coil (turn after turn, top to bottom), like current through an inductor.
    // Drawn after the housing so it shows through the translucent shell.
    const coilLight = () => {
      if (wind <= 0) return;
      const strength = wind * (hover === "winding" ? 1.25 : 1);
      // Turns between two light pulses (not a whole number, so pulses sit at different points of their turns).
      const period = 7.3;
      const tail = 0.38; // length of a pulse's glowing tail, in turns
      // Head position along the coil, in turns; it moves faster while the spool turns.
      k.head += (dt / 1000) * (0.9 + spin * 1.2);
      const head = k.head;
      const segs = 14;
      ctx.save();
      // Soft cyan haze over the whole pack.
      const haze = ctx.createLinearGradient(wx - r, 0, wx + r, 0);
      haze.addColorStop(0, `rgba(${COLORS.glow},0)`);
      haze.addColorStop(0.5, `rgba(${COLORS.glow},${(0.08 * strength).toFixed(3)})`);
      haze.addColorStop(1, `rgba(${COLORS.glow},0)`);
      ctx.fillStyle = haze;
      ctx.fillRect(wx - r, pTop, r * 2, pBot - pTop);
      ctx.lineCap = "round";
      for (let y = pTop + helixPhase * gap; y < pBot; y += gap) {
        const turn = (y - pTop) / gap;
        let px = wx + r;
        let py = y;
        for (let j = 1; j <= segs; j++) {
          const a = (j / segs) * Math.PI;
          const x = wx + Math.cos(a) * r;
          const yy = y + Math.sin(a) * r * E;
          // Position along the fibre in turns (front half of each turn = 0.5).
          const sPos = turn + (j / segs) * 0.5;
          const behind = (((head - sPos) % period) + period) % period;
          const pulse = behind < tail ? (1 - behind / tail) ** 2 : 0;
          // Brighter towards the front of the turn (facing the viewer).
          const facing = 0.55 + 0.45 * Math.sin(a);
          ctx.beginPath();
          ctx.moveTo(px, py);
          ctx.lineTo(x, yy);
          if (pulse > 0.03) {
            ctx.strokeStyle = `rgba(${COLORS.glow},${(pulse * 0.3 * strength * facing).toFixed(3)})`;
            ctx.lineWidth = 5;
            ctx.stroke();
          }
          ctx.strokeStyle = `rgba(${COLORS.glow},${((0.16 + pulse * 0.84) * strength * facing).toFixed(3)})`;
          ctx.lineWidth = 1;
          ctx.stroke();
          px = x;
          py = yy;
        }
      }
      ctx.restore();
    };

    // ---- housing (flies in from the left, overshoots and snaps)
    if (aHousing > 0) {
      const off = (1 - easeOutBack(aHousing)) * -w * 0.6 - k.pull.housing * 16;
      const flash = aHousing >= 1 ? 1 - lin(p, 0.5, 0.53) : 0;
      ctx.save();
      ctx.translate(off, 0);
      ctx.globalAlpha = clamp(aHousing * 3);
      // back edge
      ctx.strokeStyle = "#2e353e";
      ctx.beginPath();
      ctx.ellipse(cx, bottom, rx, rx * E, 0, Math.PI, Math.PI * 2);
      ctx.stroke();
      // translucent shell
      const shell = ctx.createLinearGradient(cx - rx, 0, cx + rx, 0);
      const sweep = (spin * 1.6) % 1;
      shell.addColorStop(0, "rgba(20,24,29,0.82)");
      shell.addColorStop(clamp(sweep - 0.08), "rgba(20,24,29,0.55)");
      shell.addColorStop(clamp(sweep), spin > 0 ? "rgba(120,130,140,0.32)" : "rgba(20,24,29,0.5)");
      shell.addColorStop(clamp(sweep + 0.08), "rgba(20,24,29,0.55)");
      shell.addColorStop(1, "rgba(20,24,29,0.82)");
      ctx.fillStyle = shell;
      ctx.beginPath();
      ctx.moveTo(cx - rx, top);
      ctx.lineTo(cx - rx, bottom);
      ctx.ellipse(cx, bottom, rx, rx * E, 0, Math.PI, 0, true);
      ctx.lineTo(cx + rx, top);
      ctx.ellipse(cx, top, rx, rx * E, 0, 0, Math.PI, false);
      ctx.fill();
      ctx.strokeStyle = hover === "housing" || flash > 0 ? `rgba(242,253,255,${0.6 + flash * 0.4})` : "#4a535e";
      ctx.lineWidth = 1 + flash;
      ctx.stroke();
      // top cap
      ctx.fillStyle = "rgba(26,31,37,0.9)";
      ctx.beginPath();
      ctx.ellipse(cx, top, rx, rx * E, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
    coilLight();

    // ---- nozzle (from above)
    const nozzleTop = top - H * 0.1;
    if (aNozzle > 0) {
      const off = (1 - easeOutBack(aNozzle)) * -h * 0.4 - k.pull.nozzle * 14;
      const nr = W * 0.07;
      ctx.save();
      ctx.translate(0, off);
      ctx.globalAlpha = clamp(aNozzle * 3);
      ctx.fillStyle = "#1d232a";
      ctx.strokeStyle = hover === "nozzle" ? "rgba(242,253,255,0.9)" : "#5a646f";
      ctx.beginPath();
      ctx.rect(cx - nr, nozzleTop, nr * 2, top - nozzleTop);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(cx, nozzleTop, nr, nr * E, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // ---- FC connector (from the right)
    const connX = cx + rx * 0.55;
    const connY = bottom + rx * E * 0.4;
    if (aConn > 0) {
      const off = (1 - easeOutBack(aConn)) * w * 0.5 + k.pull.connector * 14;
      const cw = W * 0.16;
      const ch = H * 0.07;
      ctx.save();
      ctx.translate(off, 0);
      ctx.globalAlpha = clamp(aConn * 3);
      ctx.fillStyle = "#1d232a";
      ctx.strokeStyle = hover === "connector" ? "rgba(242,253,255,0.9)" : "#5a646f";
      ctx.beginPath();
      ctx.rect(connX - cw / 2, connY, cw, ch);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.rect(connX - cw * 0.12, connY + ch, cw * 0.24, ch * 0.9);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // ---- the thread coming in from above: to the winding point, then through the nozzle
    const layers = 7;
    const tri = Math.abs(((wind * layers) % 2) - 1);
    const windY = mix(pTop + 4, pBot - 4, tri);
    const toNozzle = easeInOut(aNozzle);
    const endX = mix(wx + r * 0.9, cx, toNozzle);
    const endY = mix(windY, nozzleTop, toNozzle);
    const thread = new Path2D();
    thread.moveTo(cx, 0);
    if (toNozzle < 1) thread.bezierCurveTo(cx, endY * 0.5, endX, endY * 0.6, endX, endY);
    else thread.lineTo(cx, nozzleTop);
    strokeThread(ctx, thread, 1.5);
    if (wind < 1) drawSpark(ctx, endX, endY, 2.2, 0.9);

    // ---- turning: a spark runs along the spiral (front side only)
    if (spin > 0 && spin < 1) {
      const turns = 7;
      const a = spin * turns * Math.PI * 2;
      if (Math.cos(a) > -0.1) {
        const sx = cx + Math.sin(a) * rp;
        const sy = mix(pTop, pBot, spin) + Math.cos(a) * rp * E;
        drawSpark(ctx, sx, sy, 2.4, clamp(Math.cos(a) + 0.4));
      }
    }

    // ---- parameters on leader lines
    const anchors = [
      [cx + rp * 0.5, mix(pTop, pBot, 0.35)],
      [cx - rx, mix(top, bottom, 0.7)],
      [cx, nozzleTop],
      [connX, connY + H * 0.035],
    ];
    params.forEach((param, i) => {
      const el = paramRefs.current[i];
      if (!el) return;
      const o = lin(p, 0.6 + i * 0.05, 0.65 + i * 0.05);
      el.style.opacity = o.toFixed(3);
      const anchorIndex = ["length", "weight", "fibre", "connectors"].indexOf(param.key);
      const [ax, ay] = anchors[anchorIndex];
      let lx: number;
      let ly: number;
      const right = anchorIndex === 0 || anchorIndex === 3;
      if (mobile) {
        lx = i % 2 === 0 ? 20 : w / 2 + 8;
        ly = bottom + H * 0.16 + Math.floor(i / 2) * 52;
      } else {
        lx = right ? cx + rx + 70 : cx - rx - 70 - el.offsetWidth;
        ly = anchorIndex === 2 ? top - H * 0.08 : anchorIndex === 0 ? mix(top, bottom, 0.25) : anchorIndex === 1 ? mix(top, bottom, 0.62) : bottom;
      }
      el.style.transform = `translate(${lx.toFixed(0)}px, ${ly.toFixed(0)}px)`;
      if (o <= 0 || mobile) return;
      const tx = mobile ? lx + 6 : right ? lx - 6 : lx + el.offsetWidth + 6;
      const ty = ly + 4;
      const grow = easeOut(o);
      const line = new Path2D();
      line.moveTo(ax, ay);
      const mx = mobile ? tx : mix(ax, tx, 0.6);
      line.lineTo(mix(ax, mx, grow), mix(ay, ty, grow));
      if (grow > 0.6) line.lineTo(mix(mx, tx, (grow - 0.6) / 0.4), ty);
      strokeThread(ctx, line, 0.8, 0.7 * o);
      ctx.fillStyle = COLORS.core;
      ctx.beginPath();
      ctx.arc(ax, ay, 2, 0, Math.PI * 2);
      ctx.fill();
    });
  };

  useScrollScene(sectionRef, stageRef, (p) => {
    const q = reduced ? STILL : p;
    st.current.p = q;
    setCaptions(capRefs.current, q, reduced ? [[-1, 2]] : [[0.56, 2]]);
    if (reduced) draw();
  });
  useLoop(onScreen && !reduced, (_time, dt) => draw(dt));

  return (
    <section ref={sectionRef} className={`${s.scene} ${s.spool}`} data-scene="spool" data-pin="" aria-labelledby="th-spool">
      <div
        ref={stageRef}
        className={s.stage}
        data-stage=""
        onFocus={(e) => revealOnFocus(sectionRef.current, stageRef.current, e.target)}
      >
        <canvas ref={canvasRef} className={s.canvas} aria-hidden />
        <p className={s.sceneHead} aria-hidden>
          04 // {t("label")}
        </p>
        <dl className={s.params}>
          {params.map((param, i) => (
            <div
              key={param.key}
              ref={(el) => {
                paramRefs.current[i] = el;
              }}
              className={s.param}
            >
              <dt>{t(param.key)}</dt>
              <dd>{param.value}</dd>
            </div>
          ))}
        </dl>
        <p ref={tipRef} className={s.tip} aria-hidden />
        <div className={s.captions}>
          <div
            data-cap=""
            data-at="0.62"
            ref={(el) => {
              capRefs.current[0] = el;
            }}
          >
            <h2 id="th-spool" className={s.spoolTitle}>
              {spool?.name ?? t("fallbackName", { km })}
            </h2>
            <p className={s.display}>{t("tagline", { km })}</p>
            {spool ? (
              <a
                href="#zasieg"
                className={`${s.link} ${s.small} mt-3 inline-block`}
                style={{ pointerEvents: "auto" }}
              >
                {t("pick")}
              </a>
            ) : null}
          </div>
        </div>
      </div>
    </section>
  );
}
