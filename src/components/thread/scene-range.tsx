"use client";

import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { useFormatter, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { track } from "@/components/analytics/tracker";
import { useBuyerType } from "@/lib/buyer-type";
import { addToCart } from "@/lib/cart/cart-store";
import { getAvailability } from "@/lib/lead-time";
import { grossFromNet, toMajor } from "@/lib/pricing/money";
import { baseTier } from "@/lib/pricing/tiers";
import { groupSpools } from "./groups";
import { setOdometer } from "./odometer";
import { useReducedMotion, useSize } from "./engine";
import type { SpoolData, ThreadHomeProps } from "./thread-home";
import s from "./thread.module.css";

const range = (values: number[]) => {
  const v = values.filter((x) => Number.isFinite(x));
  return v.length ? [Math.min(...v), Math.max(...v)] : null;
};

/**
 * Scene 6 "Choose your range" (anchor #zasieg). A slider made of the thread: weight, price and availability
 * roll like odometer drums, the spool gets more windings, and a thread of light links the slider to the
 * matching housing card. Add to cart (sales on) or ask for a quote (sales off).
 */
export function SceneRange({ spools, lengths, salesEnabled, showPrices, currency, vatRate, leadTime }: ThreadHomeProps) {
  const t = useTranslations("Home.thread.range");
  const tA = useTranslations("Availability");
  const tP = useTranslations("Price");
  const tProduct = useTranslations("Product");
  const format = useFormatter();
  const business = useBuyerType() === "business";
  const reduced = useReducedMotion();
  const sliderId = useId();

  const values = spools.length ? spools.map((x) => x.km).sort((a, b) => a - b) : lengths;
  const [idx, setIdx] = useState(() => Math.max(0, values.indexOf(20)));
  const [added, setAdded] = useState(false);
  const km = values[Math.min(idx, values.length - 1)];
  const spool = spools.find((x) => x.km === km) ?? null;
  const groups = useMemo(() => groupSpools(spools), [spools]);
  const active = groups.findIndex((g) => g.spools.some((x) => x.km === km));

  const money = (minor: number) => format.number(toMajor(minor), { style: "currency", currency, maximumFractionDigits: 0 });
  const priceOf = (sp: SpoolData | null) => {
    const tier = sp && showPrices ? baseTier(sp.tiers) : null;
    return tier ? (business ? tier.unitNet : grossFromNet(tier.unitNet, vatRate)) : null;
  };
  const price = priceOf(spool);
  const weightText = spool?.weightKg != null ? format.number(spool.weightKg, { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : null;

  const availability = spool ? getAvailability(spool, 1, leadTime) : null;
  const availabilityText = !availability
    ? null
    : availability.kind === "in_stock"
      ? `${tA("inStock")}. ${tA("inStockShipping")}`
      : availability.kind === "preorder"
        ? `${tA("preorder")}. ${tA("preorderShippingDays", availability.leadTime)}`
        : tA("unavailable");
  // Units in stock are always shown, whatever the availability state.
  const stockText = spool ? tA("stockSpools", { count: Math.max(0, spool.stockQty) }) : null;

  // Odometer readouts.
  const kmRef = useRef<HTMLSpanElement>(null);
  const kgRef = useRef<HTMLSpanElement>(null);
  const priceRef = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    setOdometer(kmRef.current, String(km), s.drum);
    if (weightText) setOdometer(kgRef.current, weightText, s.drum);
    if (price != null) setOdometer(priceRef.current, money(price), s.drum);
  });

  // The thread from the slider thumb to the active card.
  const wrapRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const cardRefs = useRef<(HTMLLIElement | null)[]>([]);
  const wrapSize = useSize(wrapRef);
  const [link, setLink] = useState<string | null>(null);
  useLayoutEffect(() => {
    const wrap = wrapRef.current;
    const input = inputRef.current;
    const card = cardRefs.current[active];
    if (!wrap || !input || !card) return setLink(null);
    const wr = wrap.getBoundingClientRect();
    const ir = input.getBoundingClientRect();
    const cr = card.getBoundingClientRect();
    const thumb = 22;
    const frac = values.length > 1 ? idx / (values.length - 1) : 0;
    const x1 = ir.left - wr.left + thumb / 2 + frac * (ir.width - thumb);
    const y1 = ir.top - wr.top + ir.height / 2 + 12;
    const x2 = cr.left - wr.left + cr.width / 2;
    const y2 = cr.top - wr.top;
    const my = (y1 + y2) / 2;
    const section = wrap.closest("section");
    if (section) section.style.setProperty("--wire-h", `${ir.top - section.getBoundingClientRect().top + ir.height / 2}px`);
    setLink(`M${x1.toFixed(1)} ${y1.toFixed(1)} C${x1.toFixed(1)} ${my.toFixed(1)} ${x2.toFixed(1)} ${my.toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)}`);
  }, [idx, active, wrapSize, values.length]);

  const flyRef = useRef<HTMLButtonElement>(null);
  const onAdd = () => {
    if (!spool) return;
    addToCart(spool.id, 1);
    setAdded(true);
    track("add_to_cart");
    if (!reduced) flyToCart(flyRef.current);
  };

  const fill = values.length > 1 ? (idx / (values.length - 1)) * 100 : 0;

  return (
    <section id="zasieg" className={s.range} data-scene="range" aria-labelledby="th-range">
      <span className={s.wire} aria-hidden />
      <div className={s.container}>
        <header className={`${s.occlude} ${s.rangeHead}`}>
          <p className={s.label}>06 // {t("label")}</p>
          <h2 id="th-range" className={`${s.h2} mt-3`}>
            {t("title")}
          </h2>
          <p className={`${s.lead} mt-3 ${s.muted}`}>{t("lead")}</p>
        </header>

        <div ref={wrapRef} className={s.rangeWrap}>
          <div className={`${s.occlude} ${s.readouts}`}>
            <MiniSpool km={km} max={values.at(-1) ?? 90} />
            <dl className={s.readoutList}>
              <div>
                <dt>{t("length")}</dt>
                <dd className={s.readoutBig}>
                  <span ref={kmRef} className={s.odo} aria-hidden />
                  <small aria-hidden> km</small>
                  <span className="sr-only">{t("kmValue", { km })}</span>
                </dd>
              </div>
              <div>
                <dt>{t("weight")}</dt>
                <dd>
                  {weightText ? (
                    <>
                      <span ref={kgRef} className={s.odo} aria-hidden />
                      <small aria-hidden> kg</small>
                      <span className="sr-only">{t("kgValue", { kg: weightText })}</span>
                    </>
                  ) : (
                    "–"
                  )}
                </dd>
              </div>
              <div>
                <dt>{t("price")}</dt>
                <dd>
                  {price != null ? (
                    <>
                      <span ref={priceRef} className={s.odo} aria-hidden />
                      <span className="sr-only">{money(price)}</span>
                      <small className={s.readoutNote}>
                        {business ? tP("plusVat", { rate: format.number(vatRate) }) : tP("inclVat", { rate: format.number(vatRate) })}
                      </small>
                    </>
                  ) : (
                    <span className={s.readoutText}>{tP("onRequest")}</span>
                  )}
                </dd>
              </div>
              <div>
                <dt>{t("availability")}</dt>
                <dd className={s.readoutText}>{availabilityText ? `${availabilityText}. ${stockText}` : "–"}</dd>
              </div>
            </dl>
          </div>

          <div className={`${s.occlude} ${s.slider}`}>
            <label htmlFor={sliderId} className={s.label}>
              {t("slider")}
            </label>
            <input
              ref={inputRef}
              id={sliderId}
              type="range"
              min={0}
              max={values.length - 1}
              step={1}
              value={idx}
              aria-valuetext={t("kmValue", { km })}
              onChange={(e) => {
                setIdx(Number(e.target.value));
                setAdded(false);
              }}
              className={s.sliderInput}
              style={{ "--fill": `${fill}%` } as CSSProperties}
            />
            <div className={s.ticks} aria-hidden>
              {values.map((v, i) => (
                <span key={v} data-on={i === idx ? "" : undefined} style={{ left: `calc(11px + ${values.length > 1 ? i / (values.length - 1) : 0} * (100% - 22px))` }}>
                  {v}
                </span>
              ))}
            </div>
          </div>

          {link ? (
            <svg className={s.rangeLink} aria-hidden>
              <path d={link} className={s.rangeLinkHalo} />
              <path d={link} className={s.rangeLinkCore} />
            </svg>
          ) : null}

          {groups.length ? (
            <ul className={s.cards} aria-label={t("cardsLabel")}>
              {groups.map((g, i) => {
                const dia = range(g.spools.map((x) => x.diameterMm ?? NaN));
                const hgt = range(g.spools.map((x) => x.heightMm ?? NaN));
                const kgs = range(g.spools.map((x) => x.weightKg ?? NaN));
                const prices = g.spools.map(priceOf).filter((x): x is number => x != null);
                const fmt = (r: number[] | null, unit: string, digits = 0) =>
                  !r
                    ? null
                    : r[0] === r[1]
                      ? `${format.number(r[0], { maximumFractionDigits: digits })} ${unit}`
                      : `${format.number(r[0], { maximumFractionDigits: digits })}–${format.number(r[1], { maximumFractionDigits: digits })} ${unit}`;
                return (
                  <li
                    key={g.from}
                    ref={(el) => {
                      cardRefs.current[i] = el;
                    }}
                    className={s.card}
                    data-active={i === active ? "" : undefined}
                  >
                    <button
                      type="button"
                      className={s.cardButton}
                      aria-pressed={i === active}
                      onClick={() => {
                        if (i !== active) setIdx(values.indexOf(g.from));
                        setAdded(false);
                      }}
                    >
                      <CardSpool dia={dia?.[1] ?? 150} h={hgt?.[1] ?? 280} />
                      <span className={s.cardTitle}>
                        {g.from === g.to ? t("groupSingle", { km: g.from }) : t("group", { from: g.from, to: g.to })}
                      </span>
                      <span className={s.cardMeta}>
                        {dia && hgt ? <span>{t("housing", { size: `Ø ${fmt(dia, "×")} ${fmt(hgt, "mm")}` })}</span> : null}
                        {kgs ? <span>{fmt(kgs, "kg", 2)}</span> : null}
                        {prices.length ? <span>{tP("from", { price: money(Math.min(...prices)) })}</span> : null}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          ) : null}
        </div>

        <div className={`${s.occlude} ${s.actions}`}>
          {salesEnabled ? (
            <button ref={flyRef} type="button" className={s.btnPrimary} disabled={!spool || availability?.kind === "unavailable"} onClick={onAdd}>
              {t("addToCart", { km })}
            </button>
          ) : (
            <Link
              href={spool ? { pathname: "/wholesale", query: { product: spool.sku, qty: "1" } } : "/wholesale"}
              className={s.btnPrimary}
              onClick={() => track("quote_click")}
            >
              {t("askQuote", { km })}
            </Link>
          )}
          <Link href="/wholesale" className={s.btn}>
            {t("wholesale")}
          </Link>
          {spool ? (
            <Link href={{ pathname: "/product/[slug]", params: { slug: spool.slug } }} className={`${s.link} ${s.small}`}>
              {t("details")}
            </Link>
          ) : null}
          <Link href="/spool-guide" className={`${s.link} ${s.small}`}>
            {t("guide")}
          </Link>
          <p role="status" className={s.small}>
            {added ? (
              <>
                {t("added")}{" "}
                <Link href="/cart" className={s.link}>
                  {t("toCart")}
                </Link>
              </>
            ) : null}
          </p>
          {!salesEnabled ? <p className={`${s.small} basis-full`}>{tProduct("salesSoon")}</p> : null}
        </div>
      </div>
    </section>
  );
}

/** A piece of thread flies in an arc from the button to the cart (header cart or the HUD shop button). */
function flyToCart(from: HTMLElement | null) {
  const target =
    document.querySelector<HTMLElement>("[data-cart-button]") ?? document.querySelector<HTMLElement>("[data-hud-shop]");
  if (!from || !target) return;
  const a = from.getBoundingClientRect();
  const b = target.getBoundingClientRect();
  const x0 = a.left + a.width / 2;
  const y0 = a.top + a.height / 2;
  const x1 = b.left + b.width / 2;
  const y1 = b.top + b.height / 2;
  const cx = (x0 + x1) / 2;
  const cy = Math.min(y0, y1) - 160;
  const dot = document.createElement("span");
  dot.className = s.flyer;
  document.body.appendChild(dot);
  const frames: Keyframe[] = [];
  for (let i = 0; i <= 16; i++) {
    const t = i / 16;
    const x = (1 - t) * (1 - t) * x0 + 2 * (1 - t) * t * cx + t * t * x1;
    const y = (1 - t) * (1 - t) * y0 + 2 * (1 - t) * t * cy + t * t * y1;
    frames.push({ transform: `translate(${x}px, ${y}px) scale(${1 - t * 0.5})`, opacity: t > 0.9 ? 0 : 1 });
  }
  const anim = dot.animate(frames, { duration: 750, easing: "cubic-bezier(0.4, 0, 0.2, 1)" });
  anim.onfinish = () => {
    dot.remove();
    target.animate([{ boxShadow: "0 0 0 0 rgba(59,227,255,0.9)" }, { boxShadow: "0 0 0 10px rgba(59,227,255,0)" }], {
      duration: 500,
    });
  };
}

/** Spool seen from the side: more windings for longer spools. */
function MiniSpool({ km, max }: { km: number; max: number }) {
  const f = Math.sqrt(km / max);
  const r = 18 + f * 34;
  const lines = 6 + Math.round(f * 22);
  const top = 22;
  const bottom = 150;
  return (
    <svg viewBox="0 0 140 172" className={s.miniSpool} aria-hidden>
      <line x1="70" y1="0" x2="70" y2={top} className={s.miniThread} />
      <ellipse cx="70" cy={top} rx="56" ry="13" className={s.miniFlange} />
      <rect x={70 - r} y={top} width={r * 2} height={bottom - top} className={s.miniBody} />
      {Array.from({ length: lines }, (_, i) => {
        const y = top + 4 + ((bottom - top - 8) * i) / Math.max(1, lines - 1);
        return <path key={i} d={`M${70 - r} ${y} A${r} ${r * 0.26} 0 0 0 ${70 + r} ${y}`} className={s.miniWind} />;
      })}
      <ellipse cx="70" cy={bottom} rx="56" ry="13" className={s.miniFlange} />
    </svg>
  );
}

function CardSpool({ dia, h }: { dia: number; h: number }) {
  const scale = 64 / 370;
  const w = dia * scale;
  const hh = h * scale;
  return (
    <svg viewBox="0 0 60 72" className={s.cardSpool} aria-hidden>
      <g transform={`translate(${30 - w / 2} ${70 - hh})`}>
        <rect width={w} height={hh} rx="2" />
        <ellipse cx={w / 2} cy="0" rx={w / 2} ry={w * 0.13} />
      </g>
    </svg>
  );
}
