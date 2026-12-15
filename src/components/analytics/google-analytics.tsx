"use client";

import Script from "next/script";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useSyncExternalStore } from "react";
import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import {
  CONSENT_CHANGE_EVENT,
  CONSENT_OPEN_EVENT,
  CONSENT_STORAGE_KEY,
  type ConsentChoice,
  cookieDomains,
  gaCookieNames,
  parseConsent,
} from "@/lib/analytics/consent";

type Gtag = (...args: unknown[]) => void;
declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: Gtag;
  }
}

/** Stored choice; "unknown" during server rendering and before hydration. */
type ConsentState = ConsentChoice | "unset" | "unknown";

function readConsent(): ConsentState {
  try {
    return parseConsent(window.localStorage.getItem(CONSENT_STORAGE_KEY)) ?? "unset";
  } catch {
    return "unset";
  }
}

function subscribe(onChange: () => void) {
  window.addEventListener("storage", onChange);
  window.addEventListener(CONSENT_CHANGE_EVENT, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(CONSENT_CHANGE_EVENT, onChange);
  };
}

let bannerOpen = false;
function subscribeBanner(onChange: () => void) {
  const open = () => {
    bannerOpen = true;
    onChange();
  };
  window.addEventListener(CONSENT_OPEN_EVENT, open);
  window.addEventListener(CONSENT_CHANGE_EVENT, onChange);
  return () => {
    window.removeEventListener(CONSENT_OPEN_EVENT, open);
    window.removeEventListener(CONSENT_CHANGE_EVENT, onChange);
  };
}

function saveConsent(choice: ConsentChoice) {
  try {
    window.localStorage.setItem(CONSENT_STORAGE_KEY, choice);
  } catch {
    // private mode: the choice lasts for this page only
  }
  bannerOpen = false;
  window.dispatchEvent(new Event(CONSENT_CHANGE_EVENT));
}

function initGtag(id: string) {
  if (window.gtag) return;
  window.dataLayer = window.dataLayer ?? [];
  window.gtag = function gtag() {
    // gtag.js expects the `arguments` object itself, not an array.
    // eslint-disable-next-line prefer-rest-params
    window.dataLayer!.push(arguments);
  };
  window.gtag("consent", "default", {
    ad_storage: "denied",
    ad_user_data: "denied",
    ad_personalization: "denied",
    analytics_storage: "granted",
  });
  window.gtag("js", new Date());
  // Page changes in the app are picked up by GA4 "enhanced measurement" (browser history events).
  window.gtag("config", id, { allow_google_signals: false, allow_ad_personalization_signals: false });
}

function revokeGtag() {
  window.gtag?.("consent", "update", { analytics_storage: "denied" });
  for (const name of gaCookieNames(document.cookie)) {
    for (const domain of [...cookieDomains(window.location.hostname), ""]) {
      document.cookie = `${name}=; Max-Age=0; path=/${domain ? `; domain=${domain}` : ""}`;
    }
  }
}

/**
 * Google Analytics 4 with a consent banner. GA is loaded only after the visitor accepts
 * statistics cookies (no ads, no Google signals). Rendered only when a measurement ID is set.
 */
export function GoogleAnalytics({ measurementId }: { measurementId: string }) {
  const consent = useSyncExternalStore<ConsentState>(subscribe, readConsent, () => "unknown");
  const reopened = useSyncExternalStore(subscribeBanner, () => bannerOpen, () => false);
  const wasGranted = useRef(false);

  useEffect(() => {
    if (consent === "granted") {
      initGtag(measurementId);
      if (wasGranted.current === false) window.gtag?.("consent", "update", { analytics_storage: "granted" });
      wasGranted.current = true;
    } else if (consent === "denied" && wasGranted.current) {
      revokeGtag();
      wasGranted.current = false;
    }
  }, [consent, measurementId]);

  return (
    <>
      {consent === "granted" ? (
        <Script src={`https://www.googletagmanager.com/gtag/js?id=${measurementId}`} strategy="afterInteractive" />
      ) : null}
      {consent === "unset" || (reopened && consent !== "unknown") ? <ConsentBanner current={consent} /> : null}
    </>
  );
}

function ConsentBanner({ current }: { current: ConsentState }) {
  const t = useTranslations("Consent");
  return (
    <section
      aria-labelledby="consent-title"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-graphite-700 bg-graphite-950 text-sm"
    >
      <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div className="space-y-1">
          <h2 id="consent-title" className="tech-label">
            {t("title")}
          </h2>
          <p className="text-bone-300">
            {t("text")}{" "}
            <Link href="/cookies" className="text-bone-100 underline hover:text-sand-400">
              {t("policyLink")}
            </Link>
          </p>
          {current === "granted" || current === "denied" ? (
            <p className="text-bone-300">{t(current === "granted" ? "currentGranted" : "currentDenied")}</p>
          ) : null}
        </div>
        {/* Both choices look the same: refusing must be as easy as accepting. */}
        <div className="flex shrink-0 gap-3">
          <Button variant="secondary" size="sm" onClick={() => saveConsent("denied")}>
            {t("reject")}
          </Button>
          <Button variant="secondary" size="sm" onClick={() => saveConsent("granted")}>
            {t("accept")}
          </Button>
        </div>
      </div>
    </section>
  );
}

/** Footer link that re-opens the consent banner. */
export function CookieSettingsButton({ className }: { className?: string }) {
  const t = useTranslations("Consent");
  return (
    <button type="button" className={className} onClick={() => window.dispatchEvent(new Event(CONSENT_OPEN_EVENT))}>
      {t("settings")}
    </button>
  );
}
