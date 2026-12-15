/**
 * Cookie consent for Google Analytics (pure, tested). Google Analytics is loaded only after the
 * visitor accepts statistics cookies; the choice is kept in local storage and can be changed
 * at any time from the footer.
 */

export const CONSENT_STORAGE_KEY = "cookie-consent:v1";
/** Window event that re-opens the consent banner (footer "Cookie settings"). */
export const CONSENT_OPEN_EVENT = "cookie-consent:open";
/** Window event fired after the choice changes in this tab. */
export const CONSENT_CHANGE_EVENT = "cookie-consent:change";

export type ConsentChoice = "granted" | "denied";

const MEASUREMENT_ID = /^G-[A-Z0-9]{4,20}$/;

/** A valid GA4 measurement ID ("G-XXXXXXXXXX"), or null when unset or malformed. */
export function gaMeasurementId(value: string | undefined): string | null {
  const id = value?.trim().toUpperCase();
  return id && MEASUREMENT_ID.test(id) ? id : null;
}

/** Parses the stored choice; anything unexpected counts as "not decided yet". */
export function parseConsent(raw: string | null | undefined): ConsentChoice | null {
  return raw === "granted" || raw === "denied" ? raw : null;
}

/**
 * Names of Google Analytics cookies to remove after consent is withdrawn
 * (`_ga` and `_ga_<container>`), taken from a `document.cookie` string.
 */
export function gaCookieNames(cookieHeader: string): string[] {
  return cookieHeader
    .split(";")
    .map((part) => part.split("=")[0]?.trim() ?? "")
    .filter((name) => name === "_ga" || name.startsWith("_ga_") || name === "_gid" || name === "_gat");
}

/** Cookie domains to try when deleting GA cookies: GA sets them on the registrable domain (".tmfiber.pl"). */
export function cookieDomains(hostname: string): string[] {
  const host = hostname.toLowerCase();
  const parts = host.split(".");
  const domains = new Set<string>([host]);
  for (let i = 1; i < parts.length - 1; i++) domains.add(`.${parts.slice(i).join(".")}`);
  domains.add(`.${host}`);
  return [...domains];
}
