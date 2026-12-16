import "server-only";
import Stripe from "stripe";
import type { AppLocale } from "@/i18n/routing";

let client: Stripe | null = null;

/**
 * Stripe client. No apiVersion is pinned: stripe-node uses the API version current at its
 * release (documented default), which keeps the TypeScript types accurate.
 */
export function getStripe(): Stripe {
  const key = process.env.STRIPE_SECRET_KEY?.trim();
  if (!key) throw new Error("STRIPE_SECRET_KEY is not set");
  client ??= new Stripe(key, { appInfo: { name: "tmfiber-shop" } });
  return client;
}

export function isStripeConfigured() {
  return Boolean(process.env.STRIPE_SECRET_KEY?.trim());
}

export function isStripeLiveMode() {
  return process.env.STRIPE_SECRET_KEY?.trim().startsWith("sk_live_") ?? false;
}

/** Checkout page language. Stripe has no Ukrainian locale (verified 2026-12-06) → "auto". */
const STRIPE_LOCALES: Record<AppLocale, Stripe.Checkout.SessionCreateParams.Locale> = {
  pl: "pl",
  en: "en",
  uk: "auto",
  de: "de",
  fr: "fr",
  it: "it",
  sv: "sv",
  da: "da",
  nb: "nb",
  fi: "fi",
  zh: "zh",
};

export function stripeLocale(locale: AppLocale): Stripe.Checkout.SessionCreateParams.Locale {
  return STRIPE_LOCALES[locale] ?? "auto";
}
