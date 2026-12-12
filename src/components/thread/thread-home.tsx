"use client";

import { useRef, useSyncExternalStore } from "react";
import { useTranslations } from "next-intl";
import { ShoppingBag } from "lucide-react";
import { Link } from "@/i18n/navigation";
import type { LeadTimeDays } from "@/lib/lead-time";
import type { Currency } from "@/lib/pricing/money";
import type { PriceTier } from "@/lib/pricing/tiers";
import { US_PER_KM, jamLevel, sceneProgress, travelKm, useAfterFrame, wasIntroSeen } from "./engine";
import { SceneIntro } from "./scene-intro";
import { SceneFibre } from "./scene-fibre";
import { SceneJam } from "./scene-jam";
import { SceneSpool } from "./scene-spool";
import { SceneDistance } from "./scene-distance";
import { SceneRange } from "./scene-range";
import { SceneTrials } from "./scene-trials";
import { SceneConnect } from "./scene-connect";
import s from "./thread.module.css";

export type SpoolData = {
  id: string;
  sku: string;
  km: number;
  name: string;
  slug: string;
  weightKg: number | null;
  diameterMm: number | null;
  heightMm: number | null;
  stockQty: number;
  allowPreorder: boolean;
  leadTimeOverride: LeadTimeDays | null;
  tiers: PriceTier[];
};

export type ThreadHomeProps = {
  spools: SpoolData[];
  /** Lengths offered (from the catalog, or the constant list when the catalog is empty). */
  lengths: number[];
  salesEnabled: boolean;
  showPrices: boolean;
  currency: Currency;
  vatRate: number;
  leadTime: LeadTimeDays;
};

/** The home page as one continuous thread of light: nine scenes driven by scrolling. */
export function ThreadHome(props: ThreadHomeProps) {
  const { spools, lengths } = props;
  const featured = spools.find((x) => x.km === 20) ?? spools[Math.floor(spools.length / 2)] ?? null;
  const minKm = Math.min(...lengths);
  const maxKm = Math.max(...lengths);

  return (
    <div className={s.root} data-thread-home>
      <Hud />
      <SceneIntro minKm={minKm} maxKm={maxKm} />
      <SceneFibre />
      <SceneJam />
      <SceneSpool spool={featured} />
      <SceneDistance spools={spools} />
      <SceneRange {...props} />
      <SceneTrials />
      <SceneConnect />
    </div>
  );
}

const noop = () => () => {};

/** Viewfinder HUD: distance paid out, latency in glass, signal; "Shop" button from scene 1 to the end. */
function Hud() {
  const t = useTranslations("Home.thread.hud");
  const repeat = useSyncExternalStore(noop, wasIntroSeen, () => false);
  const ref = useRef<HTMLDivElement>(null);
  const distRef = useRef<HTMLElement>(null);
  const latRef = useRef<HTMLElement>(null);
  const radioRef = useRef<HTMLSpanElement>(null);
  const skipRef = useRef<HTMLAnchorElement>(null);

  useAfterFrame(() => {
    const hud = ref.current;
    const root = hud?.parentElement;
    if (!hud || !root) return;
    const q = (name: string) => root.querySelector<HTMLElement>(`[data-scene="${name}"]`);
    const stageOf = (el: HTMLElement | null) => el?.querySelector<HTMLElement>("[data-stage]") ?? null;
    const vh = window.innerHeight;
    const rootRect = root.getBoundingClientRect();

    const intro = q("intro");
    const introP = intro ? sceneProgress(intro, stageOf(intro)) : 1;
    const awake = (introP > 0.08 || rootRect.top < -vh) && rootRect.bottom > vh * 0.75;
    if (awake) hud.dataset.awake = "";
    else delete hud.dataset.awake;

    // Metres before the map scene, then the kilometres travelled on the map.
    let metres = Math.min(900, Math.max(0, -rootRect.top) * 0.1);
    const dist = q("distance");
    if (dist) {
      const r = dist.getBoundingClientRect();
      if (r.top < vh) metres = Math.max(metres, travelKm(sceneProgress(dist, stageOf(dist))) * 1000);
    }
    const km = metres / 1000;
    if (distRef.current) distRef.current.textContent = metres < 1000 ? `${Math.round(metres)} m` : `${km.toFixed(1)} km`;
    if (latRef.current) latRef.current.textContent = `${(km * US_PER_KM).toFixed(1)} µs`;

    const jam = q("jam");
    const radio = radioRef.current;
    if (jam && radio) {
      const jp = sceneProgress(jam, stageOf(jam));
      const r = jam.getBoundingClientRect();
      const inJam = r.top < vh * 0.5 && r.bottom > vh * 0.5 && jp < 0.97;
      radio.hidden = !inJam;
      radio.style.setProperty("--radio", String(1 - jamLevel(jp)));
    }

    const range = q("range");
    if (skipRef.current && range) skipRef.current.hidden = !repeat || range.getBoundingClientRect().top < vh;
  });

  return (
    <div ref={ref} className={s.hud}>
      <span className={s.corner} aria-hidden />
      <span className={s.corner} aria-hidden />
      <span className={s.corner} aria-hidden />
      <span className={s.corner} aria-hidden />
      <p className={s.osd} aria-hidden>
        <span>
          DIST <b ref={distRef}>0 m</b>
        </span>
        <span className={s.lat}>
          LAT <b ref={latRef}>0.0 µs</b>
        </span>
        <span>
          SIG <b>100%</b>
        </span>
        <span ref={radioRef} className={s.radio} hidden>
          {t("radio")}
          <span className={s.radioBar}>
            <span />
          </span>
        </span>
      </p>
      <a ref={skipRef} href="#zasieg" className={s.hudSkip} hidden>
        {t("skip")}
      </a>
      <Link href="/shop" className={s.hudShop} data-hud-shop="">
        <ShoppingBag className="size-3.5" strokeWidth={1.5} aria-hidden />
        {t("shop")}
      </Link>
    </div>
  );
}
