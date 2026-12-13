import "server-only";
import { headers } from "next/headers";
import { shippableCountries } from "@/lib/countries";
import { showPrices, type PublicSettings } from "@/lib/settings/schema";
import { pricesAllowedIn } from "./price-access";

/** Visitor country from the hosting platform's geo header (Vercel), or null. Reads request headers: call inside <Suspense>. */
export async function visitorCountry(): Promise<string | null> {
  const h = await headers();
  return h.get("x-vercel-ip-country");
}

/** The visitor's location is on the price whitelist (shipping countries, never RU/BY). */
export async function visitorInPriceRegion(settings: Pick<PublicSettings, "allowedCountries">): Promise<boolean> {
  return pricesAllowedIn(await visitorCountry(), shippableCountries(settings.allowedCountries), {
    requireCountry: process.env.VERCEL === "1",
  });
}

/**
 * Prices are shown only when the site-wide switch allows it AND the visitor is in a whitelisted country.
 * Always reads the request headers (also when the switch is off), so callers render the same way in every case.
 */
export async function showPricesToVisitor(settings: Pick<PublicSettings, "allowedCountries" | "pricesVisible" | "salesEnabled">): Promise<boolean> {
  const inRegion = await visitorInPriceRegion(settings);
  return inRegion && showPrices(settings);
}
