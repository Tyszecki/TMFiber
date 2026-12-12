"use client";

import Image from "next/image";
import { ArrowRight } from "lucide-react";
import { useLocale } from "next-intl";
import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import s from "./flight-journey.module.css";

export type JourneyImage = { url: string; alt: string } | null;

export type JourneyStep = { track: string; kicker: string; title: string; text: string; facts: string[] };

export type JourneyCopy = {
  label: string;
  title: string;
  subtitle: string;
  ctaShop: string;
  ctaWholesale: string;
  ctaGuide: string;
  hintStart: string;
  hintStartSub: string;
  hintNext: string;
  /** Raw message with a {n} placeholder (filled on the client). */
  hintNextSub: string;
  skip: string;
  sceneLabel: string;
  stepsLabel: string;
  hud: { distance: string; example: string; link: string; linkValue: string; spool: string };
  steps: JourneyStep[];
};

/* Scroll ranges: hero, then five steps; the last one holds until the end of the section. */
const HERO_END = 0.12;
const STEP_START = [0.12, 0.29, 0.46, 0.63, 0.8];
const FADE = 0.035;
/* Flight progress (share of the fibre path) at the start and end of each step. */
const FLIGHT: [number, number][] = [
  [0, 0.06],
  [0.06, 0.42],
  [0.42, 0.68],
  [0.68, 1],
  [1, 1],
];
const SPOOL_KM = 30; // the example spool shown in the HUD
const STATION = { x: 780, y: 712 };
const PATH_D = "M780 712 C 815 620, 880 555, 1000 518 S 1215 480, 1300 420 S 1400 335, 1455 320";
const RULER = { x0: STATION.x, x1: 1455, y: 838 };
/** Fibre path drawn with pathLength=1000, so the dash offset does not depend on the real length. */
const PATH_LEN = 1000;
/** Labels next to the target frame: ground module, spool, airborne module (catalog SKUs). */
const TARGETS = ["MOD-GND", "SP-30K", "MOD-SKY"];
/** Stacked layout (scene above the text) for portrait screens and narrow landscape ones. */
const STACKED_QUERY = "(orientation: portrait), (max-width: 1099px) and (min-height: 561px)";

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lin = (p: number, a: number, b: number) => clamp((p - a) / (b - a));
const ease = (t: number) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);

/** Share of the fibre path flown at overall scroll progress p. */
function flightAt(p: number) {
  for (let i = STEP_START.length - 1; i >= 0; i--) {
    if (p >= STEP_START[i]) {
      const end = STEP_START[i + 1] ?? 1;
      const [a, b] = FLIGHT[i];
      return a + (b - a) * ease(lin(p, STEP_START[i] + 0.01, end - 0.02));
    }
  }
  return 0;
}

/** Opacity of a step card: fades in after its start and out before the next one. */
function stepOpacity(p: number, i: number) {
  const a = STEP_START[i];
  const b = STEP_START[i + 1] ?? 1.5;
  if (p < a || p > b) return 0;
  return Math.min(1, (p - a) / FADE, (b - p) / FADE);
}


/** Corner brackets of a target frame around a box (SVG path data). */
function brackets(x0: number, y0: number, x1: number, y1: number, k = 14) {
  return `M${x0} ${y0 + k}V${y0}H${x0 + k}M${x1 - k} ${y0}H${x1}V${y0 + k}M${x1} ${y1 - k}V${y1}H${x1 - k}M${x0 + k} ${y1}H${x0}V${y1 - k}`;
}

type Mode = "wide" | "short" | "stacked";

/**
 * Home page scroll scene: a sticky stage in which a drone takes off from the ground station
 * and the fibre unwinds behind it. Scroll position drives the flight, the step cards and the HUD.
 */
export function FlightJourney({
  copy,
  images,
}: {
  copy: JourneyCopy;
  images: { ground: JourneyImage; spool: JourneyImage; sky: JourneyImage };
}) {
  const locale = useLocale();
  const section = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const fibre = useRef<SVGPathElement>(null);
  const glow = useRef<SVGPathElement>(null);
  const drone = useRef<SVGGElement>(null);
  const spoolFill = useRef<SVGRectElement>(null);
  const rotors = useRef<SVGGElement>(null);
  const rulerFill = useRef<SVGLineElement>(null);
  const pulses = useRef<SVGGElement>(null);
  const target = useRef<SVGGElement>(null);
  const targetFrame = useRef<SVGPathElement>(null);
  const targetLabel = useRef<SVGTextElement>(null);
  const hero = useRef<HTMLDivElement>(null);
  const cards = useRef<(HTMLDivElement | null)[]>([]);
  const insets = useRef<(HTMLElement | null)[]>([]);
  const fill = useRef<HTMLDivElement>(null);
  const bignum = useRef<HTMLSpanElement>(null);
  const hudDist = useRef<HTMLSpanElement>(null);
  const hudLeft = useRef<HTMLSpanElement>(null);
  const flown = useRef(0);
  const [active, setActive] = useState(-1);
  const [hint, setHint] = useState<"start" | "next" | null>(null);
  const [reduced, setReduced] = useState(false);
  const [mode, setMode] = useState<Mode>("wide");

  /** Scroll geometry: the stage sticks right below the site header. */
  const metrics = useCallback(() => {
    const el = section.current;
    const st = stage.current;
    if (!el || !st) return null;
    const rect = el.getBoundingClientRect();
    const stickyTop = parseFloat(getComputedStyle(st).top) || 0;
    return { rect, stickyTop, stageH: st.offsetHeight, total: el.offsetHeight - st.offsetHeight, absTop: rect.top + window.scrollY };
  }, []);

  const progress = useCallback(() => {
    const m = metrics();
    if (!m) return 0;
    return m.total > 0 ? clamp((m.stickyTop - m.rect.top) / m.total) : 1;
  }, [metrics]);

  const frame = useCallback(() => {
    const path = fibre.current;
    if (!path) return;
    const p = reduced ? 1 : progress();
    const f = reduced ? 1 : flightAt(p);
    const len = path.getTotalLength();
    flown.current = f * len;

    // Fibre paid out behind the drone.
    const offset = (PATH_LEN * (1 - f)).toFixed(2);
    fibre.current?.setAttribute("stroke-dashoffset", offset);
    glow.current?.setAttribute("stroke-dashoffset", offset);

    // Drone at the end of the fibre, leaning into the direction of flight (level at both ends).
    const scale = mode === "stacked" ? 1.8 : 1.5;
    const pt = path.getPointAtLength(flown.current);
    const ahead = path.getPointAtLength(Math.min(len, flown.current + 8));
    const dx = ahead.x - pt.x;
    const lean = dx ? (dx / Math.hypot(dx, ahead.y - pt.y)) * 11 * clamp(Math.min(f, 1 - f) * 25) : 0;
    drone.current?.setAttribute(
      "transform",
      `translate(${pt.x.toFixed(1)} ${(pt.y - 6 * scale).toFixed(1)}) rotate(${lean.toFixed(2)}) scale(${scale})`,
    );
    rotors.current?.style.setProperty("--spin", !reduced && p > 0.02 ? "running" : "paused");
    // Fibre left on the spool (drains from the top).
    spoolFill.current?.setAttribute("height", (24 * (1 - f)).toFixed(2));
    spoolFill.current?.setAttribute("y", (-22 + 24 * f).toFixed(2));

    // Distance ruler and HUD (example spool).
    rulerFill.current?.setAttribute("x2", (RULER.x0 + (RULER.x1 - RULER.x0) * f).toFixed(1));
    const km = SPOOL_KM * f;
    const nf = new Intl.NumberFormat(locale, { minimumIntegerDigits: 2, minimumFractionDigits: 1, maximumFractionDigits: 1 });
    if (hudDist.current) hudDist.current.textContent = nf.format(km);
    if (hudLeft.current) hudLeft.current.textContent = nf.format(SPOOL_KM - km);

    // Hero and step cards.
    const h = reduced ? 0 : lin(p, HERO_END - 0.05, HERO_END - 0.005);
    if (hero.current) {
      hero.current.style.opacity = String(1 - h);
      hero.current.style.transform = h ? `translateY(${(-h * 30).toFixed(1)}px)` : "";
      hero.current.style.pointerEvents = h > 0.5 ? "none" : "";
    }
    let cur = -1;
    STEP_START.forEach((a, i) => {
      if (p >= a) cur = i;
    });
    cards.current.forEach((c, i) => {
      if (!c) return;
      const o = reduced ? 1 : stepOpacity(p, i);
      c.style.opacity = String(o);
      c.style.transform = o < 1 ? `translateY(${((1 - o) * 24).toFixed(1)}px)` : "";
      c.style.pointerEvents = o > 0.5 ? "auto" : "none";
    });
    insets.current.forEach((el, i) => {
      if (!el) return;
      const o = reduced ? 0 : stepOpacity(p, i);
      el.style.opacity = String(o);
      el.style.transform = o < 1 ? `translateY(${((1 - o) * 20).toFixed(1)}px)` : "";
    });

    // Target frame around the subject of steps 1-3: the station, then the drone.
    const ti = cur >= 0 && cur < TARGETS.length ? cur : -1;
    const to = reduced || ti < 0 ? 0 : stepOpacity(p, ti);
    if (target.current) target.current.style.opacity = String(to);
    if (to > 0) {
      const half = 72 * scale + 16;
      const top = pt.y - 52 * scale - 16;
      const bottom = ti === 0 ? 800 : pt.y + 16;
      targetFrame.current?.setAttribute("d", brackets(pt.x - half, top, pt.x + half, bottom));
      targetLabel.current?.setAttribute("x", (pt.x - half).toFixed(1));
      targetLabel.current?.setAttribute("y", (top - 10).toFixed(1));
      if (targetLabel.current) targetLabel.current.textContent = TARGETS[ti];
    }

    if (fill.current) fill.current.style.transform = `scaleX(${lin(p, STEP_START[0], 1).toFixed(4)})`;
    if (bignum.current) bignum.current.textContent = cur >= 0 ? `0${cur + 1}` : "";
    setActive(cur);
  }, [locale, mode, progress, reduced]);

  // Reduced motion and layout mode.
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const ms = window.matchMedia(STACKED_QUERY);
    const mh = window.matchMedia("(max-height: 560px)");
    const update = () => {
      setReduced(mq.matches);
      setMode(ms.matches ? "stacked" : mh.matches ? "short" : "wide");
    };
    update();
    for (const m of [mq, ms, mh]) m.addEventListener("change", update);
    return () => {
      for (const m of [mq, ms, mh]) m.removeEventListener("change", update);
    };
  }, []);

  // Scroll-driven frame.
  useEffect(() => {
    let raf = 0;
    const req = () => {
      if (!raf)
        raf = requestAnimationFrame(() => {
          raf = 0;
          frame();
        });
    };
    frame();
    window.addEventListener("scroll", req, { passive: true });
    window.addEventListener("resize", req);
    return () => {
      if (raf) cancelAnimationFrame(raf);
      window.removeEventListener("scroll", req);
      window.removeEventListener("resize", req);
    };
  }, [frame]);

  // Light pulses travelling along the paid-out fibre (time-based, only while the scene is on screen).
  useEffect(() => {
    const el = section.current;
    if (reduced || !el) return;
    let raf = 0;
    let visible = false;
    const tick = (t: number) => {
      raf = 0;
      const path = fibre.current;
      if (!visible || !path) return;
      const items = Array.from(pulses.current?.children ?? []);
      const done = flown.current;
      items.forEach((c, i) => {
        if (done < 12) return c.setAttribute("opacity", "0");
        const k = ((t / 2400 + i / items.length) % 1) * done;
        const pt = path.getPointAtLength(k);
        c.setAttribute("cx", pt.x.toFixed(1));
        c.setAttribute("cy", pt.y.toFixed(1));
        c.setAttribute("opacity", (0.25 + 0.75 * Math.sin(Math.PI * (k / done))).toFixed(2));
      });
      raf = requestAnimationFrame(tick);
    };
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible && !raf) raf = requestAnimationFrame(tick);
    });
    io.observe(el);
    return () => {
      io.disconnect();
      if (raf) cancelAnimationFrame(raf);
    };
  }, [reduced]);

  // Scroll hint: shown after a pause while the stage is pinned, hidden while scrolling.
  useEffect(() => {
    if (reduced) return;
    let idle: ReturnType<typeof setTimeout> | undefined;
    const show = () => {
      const m = metrics();
      if (!m) return;
      const pinned = m.rect.top <= m.stickyTop + 2 && m.rect.bottom >= m.stickyTop + m.stageH - 2;
      const p = progress();
      setHint(pinned && p < STEP_START[4] ? (p < HERO_END ? "start" : "next") : null);
    };
    const onScroll = () => {
      setHint(null);
      clearTimeout(idle);
      idle = setTimeout(show, 2200);
    };
    idle = setTimeout(show, 1200);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      clearTimeout(idle);
      window.removeEventListener("scroll", onScroll);
    };
  }, [metrics, progress, reduced]);

  const goTo = (v: number, instant = false) => {
    const m = metrics();
    if (!m) return;
    window.scrollTo({ top: m.absTop - m.stickyTop + v * m.total + 1, behavior: reduced || instant ? "instant" : "smooth" });
  };
  const next = () => {
    const p = progress();
    goTo(STEP_START.map((a) => a + 0.06).find((a) => a > p + 0.02) ?? 1);
  };
  const skip = () => {
    const m = metrics();
    if (m) window.scrollTo({ top: m.absTop + section.current!.offsetHeight - m.stickyTop, behavior: reduced ? "instant" : "smooth" });
  };
  /** Keyboard users tabbing into a step card get the scene moved to that step. */
  const focusStep = (i: number) => {
    if (!reduced && active !== i) goTo(STEP_START[i] + 0.06, true);
  };

  // The whole scene always stays visible; the terrain is drawn wider than the view box to fill the edges.
  const view = mode === "stacked" ? { box: "700 225 820 665", ar: "xMidYMid meet" } : { box: "0 0 1600 900", ar: "xMaxYMax meet" };
  const nextStep = Math.min(5, Math.max(1, active + 2));
  const insetImages = [images.ground, images.spool, images.sky];
  const hudNumber = new Intl.NumberFormat(locale, { minimumIntegerDigits: 2, minimumFractionDigits: 1, maximumFractionDigits: 1 });

  return (
    <section
      ref={section}
      className={cn(s.journey, reduced && s.reduced)}
      data-mode={mode}
      aria-labelledby="journey-title"
    >
      <div ref={stage} className={s.stage}>
        <div className={s.grid} aria-hidden />
        <svg className={s.scene} viewBox={view.box} preserveAspectRatio={view.ar} role="img" aria-label={copy.sceneLabel}>
          <defs>
            <filter id="fj-glow" x="-10%" y="-10%" width="120%" height="120%">
              <feGaussianBlur stdDeviation="6" />
            </filter>
            <filter id="fj-dot" x="-300%" y="-300%" width="700%" height="700%">
              <feGaussianBlur stdDeviation="3" result="b" />
              <feMerge>
                <feMergeNode in="b" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {/* Contour lines */}
          <g className={s.contours} fill="none">
            <path d="M1010 110 C 1150 50, 1360 60, 1480 140 S 1590 320, 1450 380 S 1110 370, 1040 290 S 930 160, 1010 110 Z" />
            <path d="M1070 150 C 1180 100, 1340 110, 1430 170 S 1510 310, 1410 340 S 1140 330, 1090 270 S 1010 190, 1070 150 Z" />
            <path d="M1130 190 C 1210 155, 1320 160, 1380 205 S 1430 290, 1365 305 S 1180 295, 1145 255 S 1090 215, 1130 190 Z" />
            <path d="M140 150 C 260 90, 440 120, 500 210 S 430 360, 300 350 S 80 300, 90 220 S 100 170, 140 150 Z" />
            <path d="M190 190 C 270 150, 390 170, 430 230 S 380 320, 290 312 S 150 280, 160 235 S 160 205, 190 190 Z" />
            <path d="M560 470 C 640 430, 760 440, 800 500 S 760 600, 660 596 S 520 560, 530 515 S 530 485, 560 470 Z" />
          </g>

          {/* Terrain */}
          <path
            className={s.ridgeFar}
            d="M-1600 720 L-400 720 C -200 705, 0 735, 160 700 S 300 720, 420 705 S 700 670, 860 700 S 1120 690, 1260 670 S 1480 700, 1600 690 S 1800 700, 2000 690 L3200 690 L3200 1000 L-1600 1000 Z"
          />
          <path
            className={s.ridge}
            d="M-1600 785 L-400 785 C -200 770, 0 795, 200 768 S 380 788, 560 776 S 900 760, 1100 772 S 1400 790, 1600 770 S 1800 780, 2000 772 L3200 772 L3200 1000 L-1600 1000 Z"
          />

          {/* Distance ruler (example spool) */}
          <g className={s.ruler}>
            <line x1={RULER.x0} x2={RULER.x1} y1={RULER.y} y2={RULER.y} />
            <line ref={rulerFill} className={s.rulerFill} x1={RULER.x0} x2={RULER.x0} y1={RULER.y} y2={RULER.y} />
            {Array.from({ length: 7 }, (_, i) => {
              const x = RULER.x0 + ((RULER.x1 - RULER.x0) * i) / 6;
              return (
                <g key={i}>
                  <line x1={x} x2={x} y1={RULER.y - (i % 6 ? 4 : 8)} y2={RULER.y + (i % 6 ? 4 : 8)} />
                  <text x={x} y={RULER.y + 26} textAnchor="middle">
                    {i * 5} km
                  </text>
                </g>
              );
            })}
          </g>

          {/* Ground station */}
          <g className={s.station}>
            <line x1={STATION.x - 25} y1="790" x2={STATION.x - 10} y2="746" />
            <line x1={STATION.x + 25} y1="790" x2={STATION.x + 10} y2="746" />
            <line x1={STATION.x} y1="796" x2={STATION.x} y2="746" />
            <rect x={STATION.x - 40} y={STATION.y} width="80" height="34" rx="3" />
            <rect x={STATION.x - 32} y={STATION.y + 7} width="30" height="20" rx="1" className={s.screen} />
            <text x={STATION.x + 4} y={STATION.y + 22}>
              GND
            </text>
          </g>

          {/* Planned route and the fibre */}
          <path d={PATH_D} className={s.route} />
          <path
            ref={glow}
            d={PATH_D}
            pathLength={PATH_LEN}
            strokeDasharray={`${PATH_LEN} ${PATH_LEN}`}
            strokeDashoffset={PATH_LEN}
            className={s.fibreGlow}
            filter="url(#fj-glow)"
          />
          <path
            ref={fibre}
            d={PATH_D}
            pathLength={PATH_LEN}
            strokeDasharray={`${PATH_LEN} ${PATH_LEN}`}
            strokeDashoffset={PATH_LEN}
            className={s.fibre}
          />
          <g ref={pulses} filter="url(#fj-dot)">
            {[0, 1, 2, 3, 4].map((i) => (
              <circle key={i} r="3" className={s.pulse} opacity="0" />
            ))}
          </g>

          {/* Target frame */}
          <g ref={target} className={s.target} style={{ opacity: 0 }}>
            <path ref={targetFrame} />
            <text ref={targetLabel} />
          </g>

          {/* Drone with the spool canister; the canister bottom is the end of the fibre. */}
          <g ref={drone} transform={`translate(${STATION.x} ${STATION.y - 9}) scale(1.5)`}>
            <g className={s.drone}>
              <path d="M-20 -36 L-56 -44 M20 -36 L56 -44" className={s.arms} />
              <rect x="-24" y="-46" width="48" height="18" rx="4" className={s.body} />
              <circle cx="17" cy="-37" r="3.2" className={s.lens} />
              <rect x="-11" y="-26" width="22" height="32" rx="3" className={s.canister} />
              <rect ref={spoolFill} x="-7" y="-22" width="14" height="24" className={s.spoolFill} />
            </g>
            <g ref={rotors} className={s.rotors}>
              <line x1="-56" y1="-44" x2="-56" y2="-50" />
              <line x1="56" y1="-44" x2="56" y2="-50" />
              <ellipse cx="-56" cy="-51" rx="20" ry="2.6" />
              <ellipse cx="56" cy="-51" rx="20" ry="2.6" />
            </g>
          </g>
        </svg>

        {/* HUD */}
        <div className={s.hud} aria-hidden>
          <span className={s.hudLabel}>{copy.hud.example}</span>
          <dl>
            <div>
              <dt>{copy.hud.distance}</dt>
              <dd>
                <span ref={hudDist}>{hudNumber.format(0)}</span> km
              </dd>
            </div>
            <div className={s.hudSpool}>
              <dt>{copy.hud.spool}</dt>
              <dd>
                <span ref={hudLeft}>{hudNumber.format(SPOOL_KM)}</span> km
              </dd>
            </div>
            <div className={s.hudLink}>
              <dt>{copy.hud.link}</dt>
              <dd className={s.live}>{copy.hud.linkValue}</dd>
            </div>
          </dl>
        </div>

        <span ref={bignum} className={s.bignum} aria-hidden />

        {/* Product photos for steps 1-3 */}
        {insetImages.map((img, i) =>
          img ? (
            <figure key={i} ref={(el) => void (insets.current[i] = el)} className={s.inset} aria-hidden style={{ opacity: 0 }}>
              <div className={s.insetPhoto}>
                <Image src={img.url} alt="" fill sizes="(min-width: 1100px) 16rem, 9rem" className="object-contain p-3" />
              </div>
              <figcaption>
                <b>{TARGETS[i]}</b> <span>{img.alt}</span>
              </figcaption>
            </figure>
          ) : null,
        )}

        {/* Copy */}
        <div className={s.copy}>
          <div ref={hero} className={s.hero} onFocus={() => !reduced && progress() > HERO_END - 0.05 && goTo(0, true)}>
            <p className={s.eyebrow}>{copy.label}</p>
            <h1 id="journey-title" className={s.title}>
              {copy.title}
            </h1>
            <p className={s.lead}>{copy.subtitle}</p>
            <div className={s.row}>
              <Button asChild size="lg">
                <Link href="/shop">
                  {copy.ctaShop}
                  <ArrowRight strokeWidth={1.5} aria-hidden />
                </Link>
              </Button>
              <Button asChild size="lg" variant="secondary">
                <Link href="/wholesale">{copy.ctaWholesale}</Link>
              </Button>
            </div>
          </div>

          {copy.steps.map((step, i) => (
            <div
              key={step.track}
              ref={(el) => void (cards.current[i] = el)}
              className={s.card}
              style={{ opacity: 0 }}
              onFocus={() => focusStep(i)}
            >
              <p className={s.step}>
                <b>0{i + 1}</b> {step.kicker}
              </p>
              <h2 className={s.cardTitle}>{step.title}</h2>
              <p className={s.text}>{step.text}</p>
              {step.facts.length ? (
                <ul className={s.facts}>
                  {step.facts.map((fact) => (
                    <li key={fact}>{fact}</li>
                  ))}
                </ul>
              ) : null}
              {i === 3 ? (
                <div className={s.row}>
                  <Button asChild variant="secondary">
                    <Link href="/spool-guide">
                      {copy.ctaGuide}
                      <ArrowRight strokeWidth={1.5} aria-hidden />
                    </Link>
                  </Button>
                </div>
              ) : null}
              {i === 4 ? (
                <div className={s.row}>
                  <Button asChild>
                    <Link href="/shop">
                      {copy.ctaShop}
                      <ArrowRight strokeWidth={1.5} aria-hidden />
                    </Link>
                  </Button>
                  <Button asChild variant="secondary">
                    <Link href="/wholesale">{copy.ctaWholesale}</Link>
                  </Button>
                </div>
              ) : null}
            </div>
          ))}
        </div>

        {/* Progress track */}
        <nav className={s.track} aria-label={copy.stepsLabel}>
          <div className={s.trackLine} />
          <div ref={fill} className={s.trackFill} />
          <ol>
            {copy.steps.map((step, i) => (
              <li key={step.track}>
                <button
                  type="button"
                  className={cn(s.dot, i <= active && s.dotOn, i === active && s.dotActive)}
                  onClick={() => goTo(STEP_START[i] + 0.06)}
                  aria-current={i === active ? "step" : undefined}
                >
                  <span className={s.dotLabel}>{step.track}</span>
                </button>
              </li>
            ))}
          </ol>
        </nav>

        <button
          type="button"
          className={cn(s.hint, hint && s.hintShow)}
          onClick={next}
          tabIndex={hint ? 0 : -1}
          aria-hidden={!hint}
        >
          <span className={s.mouse} aria-hidden />
          <span>
            {hint === "next" ? copy.hintNext : copy.hintStart}
            <small>{hint === "next" ? copy.hintNextSub.replace("{n}", String(nextStep)) : copy.hintStartSub}</small>
          </span>
        </button>
        <button type="button" className={s.skip} onClick={skip}>
          {copy.skip}
        </button>
      </div>
    </section>
  );
}
