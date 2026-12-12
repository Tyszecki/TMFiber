import { z } from "zod";
import { DEFAULT_ALLOWED_COUNTRIES } from "@/lib/countries";
import { DEFAULT_LEAD_TIME_DAYS } from "@/lib/catalog-constants";

/** Zod schemas for the public rows of the `settings` table, with safe defaults. */
const minorByCurrency = z.object({ PLN: z.number().int().nullable(), EUR: z.number().int().nullable() });

const contactPerson = z.object({
  name: z.string(),
  address: z.string(),
  contact: z.string(),
});

export const companySchema = z.object({
  brand_name: z.string().default("TMFiber"),
  legal_name: z.string().nullable().default(null),
  address: z
    .object({
      street: z.string(),
      postal_code: z.string(),
      city: z.string(),
      country: z.string().length(2),
    })
    .nullable()
    .default(null),
  vat_id: z.string().nullable().default(null),
  email: z.string().nullable().default(null),
  /** Separate address for complaints (returns page); falls back to `email`. */
  complaints_email: z.string().nullable().default(null),
  phones: z.array(z.string()).default([]),
  /** Phone numbers for WhatsApp and Telegram buttons (contact page, footer); empty = no button. */
  whatsapp: z.string().nullable().default(null),
  telegram: z.string().nullable().default(null),
});

export const leadTimeSchema = z
  .object({ min: z.number().int().min(0), max: z.number().int().min(0) })
  .refine((v) => v.min <= v.max);

export const shippingRateSchema = z.object({
  max_weight_kg: z.number().positive(),
  net: minorByCurrency,
});

export const shippingSchema = z.object({
  zones: z.record(z.string(), z.array(z.string())),
  rates: z.record(z.string(), z.array(shippingRateSchema)).nullable(),
  free_shipping_threshold_net: minorByCurrency.nullable(),
  is_test_data: z.boolean().default(false),
});

export const vatSchema = z.object({
  domestic_rate: z.number(),
  standard_rates: z.record(z.string(), z.number()),
  source: z.string().optional(),
  needs_accountant_review: z.boolean().optional(),
});

export const thresholdsSchema = z.object({
  end_user_statement_net: minorByCurrency,
  new_customer_max_qty: z.number().int().nullable(),
});

export const legalSchema = z.object({
  docs_approved: z.boolean(),
  terms_version: z.string(),
});

export type CompanySettings = z.infer<typeof companySchema>;
export type ShippingSettings = z.infer<typeof shippingSchema>;
export type VatSettings = z.infer<typeof vatSchema>;
export type ContactPerson = z.infer<typeof contactPerson>;

export type PublicSettings = {
  company: CompanySettings;
  euResponsiblePerson: ContactPerson | null;
  returnAddress: ContactPerson | null;
  leadTimeDays: { min: number; max: number };
  allowedCountries: string[];
  shipping: ShippingSettings | null;
  vat: VatSettings;
  ossEnabled: boolean;
  /** Sales switch (settings.sales_enabled). Off = checkout closed, "request a quote" instead of the cart. */
  salesEnabled: boolean;
  /** Price switch (settings.prices_visible). Off = no prices anywhere on the site, only "price on request". */
  pricesVisible: boolean;
  thresholds: z.infer<typeof thresholdsSchema> | null;
  legal: z.infer<typeof legalSchema>;
};

export const DEFAULT_PUBLIC_SETTINGS: PublicSettings = {
  company: companySchema.parse({ legal_name: "TMFiber", phones: ["+48 691 109 100", "+48 514 259 564"] }),
  euResponsiblePerson: null,
  returnAddress: null,
  leadTimeDays: { ...DEFAULT_LEAD_TIME_DAYS },
  allowedCountries: [...DEFAULT_ALLOWED_COUNTRIES],
  shipping: null,
  vat: { domestic_rate: 23, standard_rates: { PL: 23 } },
  ossEnabled: false,
  salesEnabled: false,
  pricesVisible: false,
  thresholds: null,
  legal: { docs_approved: false, terms_version: "draft-1" },
};

function pick<T>(schema: z.ZodType<T>, value: unknown, fallback: T, key: string): T {
  if (value === undefined) return fallback;
  const parsed = schema.safeParse(value);
  if (!parsed.success) {
    console.warn(`[settings] invalid value for "${key}", using default`, parsed.error.issues[0]);
    return fallback;
  }
  return parsed.data;
}

/** Builds typed settings from raw `settings` rows; invalid or missing keys fall back to defaults. */
export function parsePublicSettings(rows: { key: string; value: unknown }[]): PublicSettings {
  const raw = Object.fromEntries(rows.map((r) => [r.key, r.value]));
  const d = DEFAULT_PUBLIC_SETTINGS;
  return {
    company: pick(companySchema, raw.company, d.company, "company"),
    euResponsiblePerson: pick(contactPerson.nullable(), raw.eu_responsible_person, null, "eu_responsible_person"),
    returnAddress: pick(contactPerson.nullable(), raw.return_address, null, "return_address"),
    leadTimeDays: pick(leadTimeSchema, raw.lead_time_days, d.leadTimeDays, "lead_time_days"),
    allowedCountries: pick(z.array(z.string().length(2)), raw.allowed_countries, d.allowedCountries, "allowed_countries"),
    shipping: pick(shippingSchema.nullable(), raw.shipping, null, "shipping"),
    vat: pick(vatSchema, raw.vat, d.vat, "vat"),
    ossEnabled: pick(z.boolean(), raw.oss_enabled, false, "oss_enabled"),
    salesEnabled: pick(z.boolean(), raw.sales_enabled, false, "sales_enabled"),
    pricesVisible: pick(z.boolean(), raw.prices_visible, false, "prices_visible"),
    thresholds: pick(thresholdsSchema.nullable(), raw.thresholds, null, "thresholds"),
    legal: pick(legalSchema, raw.legal, d.legal, "legal"),
  };
}

/** Prices are shown when the price switch is on; online sales always need visible prices. */
export function showPrices(s: Pick<PublicSettings, "pricesVisible" | "salesEnabled">): boolean {
  return s.pricesVisible || s.salesEnabled;
}
