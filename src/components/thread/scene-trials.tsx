"use client";

import { useRef } from "react";
import { useTranslations } from "next-intl";
import { easeOut, lin, mix, useReducedMotion, useScrollScene } from "./engine";
import s from "./thread.module.css";

const TILES = ["bend", "tension", "temperature", "attenuation"] as const;
const TRUST = ["poland", "company", "shipping", "stock"] as const;

/**
 * Scene 7. Four tiles with values from the datasheet (no invented test results) and small scroll-driven
 * animations; the signal stays at 100% in every tile. Below: facts that build trust.
 */
export function SceneTrials() {
  const t = useTranslations("Home.thread.trials");
  const reduced = useReducedMotion();
  const sectionRef = useRef<HTMLElement>(null);
  const bendRef = useRef<SVGPathElement>(null);
  const tensionRef = useRef<HTMLElement>(null);
  const tensionBar = useRef<SVGRectElement>(null);
  const tempRef = useRef<HTMLElement>(null);
  const tempBar = useRef<SVGRectElement>(null);
  const attRef = useRef<SVGPathElement>(null);

  useScrollScene(sectionRef, null, (raw) => {
    const p = reduced ? 1 : raw;
    // Bend: the loop gets tighter, the light still goes round.
    const b = easeOut(lin(p, 0.15, 0.5));
    const r = mix(34, 12, b);
    const top = (78 - 2 * r).toFixed(1);
    const rr = r.toFixed(1);
    bendRef.current?.setAttribute("d", `M6 78 L60 78 A${rr} ${rr} 0 1 0 60 ${top} A${rr} ${rr} 0 1 0 60 78 L114 78`);
    // Tension: gauge to 60 N.
    const n = easeOut(lin(p, 0.2, 0.55));
    if (tensionRef.current) tensionRef.current.textContent = `${Math.round(n * 60)} N`;
    tensionBar.current?.setAttribute("width", (n * 100).toFixed(1));
    // Temperature: sweep −40 → +85 °C.
    const tt = easeOut(lin(p, 0.25, 0.6));
    const temp = Math.round(mix(-40, 85, tt));
    if (tempRef.current) tempRef.current.textContent = `${temp > 0 ? "+" : temp < 0 ? "−" : ""}${Math.abs(temp)} °C`;
    tempBar.current?.setAttribute("width", (tt * 100).toFixed(1));
    // Attenuation: a long, almost flat signal line.
    const a = easeOut(lin(p, 0.3, 0.65));
    attRef.current?.setAttribute("d", `M10 40 L${(10 + a * 100).toFixed(1)} ${(40 + a * 1.5).toFixed(1)}`);
  });

  return (
    <section ref={sectionRef} className={s.trials} data-scene="trials" aria-labelledby="th-trials">
      <span className={s.wire} aria-hidden />
      <div className={s.container}>
        <header className={`${s.occlude} ${s.rangeHead}`}>
          <p className={s.label}>07 // {t("label")}</p>
          <h2 id="th-trials" className={`${s.h2} mt-3`}>
            {t("title")}
          </h2>
          <p className={`${s.lead} mt-3 ${s.muted}`}>{t("lead")}</p>
        </header>

        <ul className={s.tiles}>
          {TILES.map((tile) => (
            <li key={tile} className={s.tile}>
              <svg viewBox="0 0 120 90" className={s.tileArt} aria-hidden>
                {tile === "bend" ? <path ref={bendRef} className={s.tileThread} d="M10 70 L110 70" /> : null}
                {tile === "tension" ? (
                  <>
                    <line x1="10" y1="45" x2="110" y2="45" className={s.tileThread} />
                    <rect x="10" y="66" width="100" height="4" className={s.tileTrack} />
                    <rect ref={tensionBar} x="10" y="66" width="0" height="4" className={s.tileFill} />
                  </>
                ) : null}
                {tile === "temperature" ? (
                  <>
                    <line x1="10" y1="45" x2="110" y2="45" className={s.tileThread} />
                    <rect x="10" y="66" width="100" height="4" className={s.tileTrack} />
                    <rect ref={tempBar} x="10" y="66" width="0" height="4" className={s.tileFill} />
                  </>
                ) : null}
                {tile === "attenuation" ? <path ref={attRef} className={s.tileThread} d="M10 40 L10 40" /> : null}
              </svg>
              <p className={s.tileValue}>
                {tile === "tension" ? (
                  <>
                    <span ref={tensionRef} aria-hidden>
                      60 N
                    </span>
                    <span className="sr-only">60 N</span>
                  </>
                ) : tile === "temperature" ? (
                  <>
                    <span ref={tempRef} aria-hidden>
                      +85 °C
                    </span>
                    <span className="sr-only">{t("temperatureValue")}</span>
                  </>
                ) : (
                  t(`${tile}Value`)
                )}
              </p>
              <h3 className={s.tileTitle}>{t(`${tile}Title`)}</h3>
              <p className={s.small}>{t(`${tile}Text`)}</p>
              <p className={s.tileSig} aria-hidden>
                SIG <b>100%</b>
              </p>
            </li>
          ))}
        </ul>

        <ul className={`${s.occlude} ${s.trust}`} aria-label={t("trustLabel")}>
          {TRUST.map((k) =>
            k === "stock" ? (
              <li key={k} className={s.trustStock}>
                {t.rich("trust.stock", { gold: (chunks) => <strong className={s.gold}>{chunks}</strong> })}
              </li>
            ) : (
              <li key={k}>{t(`trust.${k}`)}</li>
            ),
          )}
        </ul>
      </div>
    </section>
  );
}
