import { z } from "zod";
import { isBlockedCountry } from "@/lib/countries";
import { companySchema, leadTimeSchema, legalSchema, shippingSchema, thresholdsSchema, vatSchema } from "@/lib/settings/schema";

/** Converts admin form fields into the JSON stored in `settings` (pure; unit-tested). */
export type SettingsKey =
  | "company"
  | "eu_responsible_person"
  | "return_address"
  | "bank_accounts"
  | "lead_time_days"
  | "allowed_countries"
  | "shipping"
  | "vat"
  | "oss_enabled"
  | "sales_enabled"
  | "prices_visible"
  | "thresholds"
  | "legal"
  | "notification_emails";

type Get = (name: string) => string;
const minorOrNull = (v: string) => (v.trim() === "" ? null : Math.round(Number(v.replace(",", ".")) * 100));
const list = (v: string) => v.split(/[\s,;]+/).map((x) => x.trim()).filter(Boolean);
const person = (get: Get, p: string) => (get(`${p}_name`) ? { name: get(`${p}_name`), address: get(`${p}_address`), contact: get(`${p}_contact`) } : null);
const bank = (get: Get, c: string) =>
  get(`${c}_iban`) ? { holder: get(`${c}_holder`), iban: get(`${c}_iban`), bank_name: get(`${c}_bank_name`) || undefined, swift: get(`${c}_swift`) || undefined } : null;

/** Parses "5; 25.00; 6.00" lines → [{max_weight_kg, net: {PLN, EUR}}]. */
export function parseRateLines(text: string) {
  return text
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean)
    .map((line) => {
      const [kg, pln, eur] = line.split(/[;|\t]/).map((x) => x.trim());
      return { max_weight_kg: Number(kg.replace(",", ".")), net: { PLN: minorOrNull(pln ?? ""), EUR: minorOrNull(eur ?? "") } };
    });
}

export function formatRateLines(rates: { max_weight_kg: number; net: { PLN: number | null; EUR: number | null } }[] | undefined) {
  const f = (v: number | null) => (v == null ? "" : (v / 100).toFixed(2));
  return (rates ?? []).map((r) => `${r.max_weight_kg}; ${f(r.net.PLN)}; ${f(r.net.EUR)}`).join("\n");
}

export function buildSettingValue(key: SettingsKey, get: Get, getAll: (name: string) => string[]): { ok: true; value: unknown } | { ok: false; error: string } {
  const check = <T,>(schema: z.ZodType<T>, value: unknown) => {
    const r = schema.safeParse(value);
    return r.success ? ({ ok: true, value: r.data } as const) : ({ ok: false, error: r.error.issues[0]?.path.join(".") || "invalid" } as const);
  };
  switch (key) {
    case "company":
      return check(companySchema, {
        brand_name: get("brand_name") || "TMFiber",
        legal_name: get("legal_name") || null,
        address: get("street") ? { street: get("street"), postal_code: get("postal_code"), city: get("city"), country: (get("country") || "PL").toUpperCase() } : null,
        vat_id: get("vat_id") || null,
        email: get("email") || null,
        complaints_email: get("complaints_email") || null,
        phones: get("phones").split("\n").map((p) => p.trim()).filter(Boolean),
        whatsapp: get("whatsapp") || null,
        telegram: get("telegram") || null,
      });
    case "eu_responsible_person":
    case "return_address":
      return { ok: true, value: person(get, "p") };
    case "bank_accounts":
      return { ok: true, value: { PLN: bank(get, "PLN"), EUR: bank(get, "EUR") } };
    case "lead_time_days":
      return check(leadTimeSchema, { min: Number(get("min")), max: Number(get("max")) });
    case "allowed_countries": {
      const codes = [...getAll("country"), ...get("country_extra").split(/[\s,;]+/)].map((c) => c.trim().toUpperCase()).filter((c) => /^[A-Z]{2}$/.test(c) && !isBlockedCountry(c));
      return codes.length ? { ok: true, value: [...new Set(codes)] } : { ok: false, error: "allowed_countries" };
    }
    case "shipping": {
      const zones: Record<string, string[]> = {};
      const rates: Record<string, ReturnType<typeof parseRateLines>> = {};
      for (const zone of getAll("zone")) {
        const name = zone.toUpperCase().replace(/[^A-Z0-9_]/g, "");
        if (!name) continue;
        zones[name] = list(get(`countries_${zone}`)).map((c) => c.toUpperCase());
        rates[name] = parseRateLines(get(`rates_${zone}`));
      }
      const threshold = { PLN: minorOrNull(get("free_PLN")), EUR: minorOrNull(get("free_EUR")) };
      return check(shippingSchema, {
        zones,
        rates,
        free_shipping_threshold_net: threshold.PLN == null && threshold.EUR == null ? null : threshold,
        is_test_data: get("is_test_data") === "on",
      });
    }
    case "vat": {
      const standard_rates: Record<string, number> = {};
      for (const line of get("standard_rates").split("\n")) {
        const [c, r] = line.split("=").map((x) => x?.trim());
        if (c && r) standard_rates[c.toUpperCase()] = Number(r.replace(",", "."));
      }
      return check(vatSchema, { domestic_rate: Number(get("domestic_rate").replace(",", ".")), standard_rates, source: get("source") || undefined, needs_accountant_review: get("needs_review") === "on" });
    }
    case "oss_enabled":
      return { ok: true, value: get("oss_enabled") === "on" };
    case "sales_enabled":
      return { ok: true, value: get("sales_enabled") === "on" };
    case "prices_visible":
      return { ok: true, value: get("prices_visible") === "on" };
    case "thresholds":
      return check(thresholdsSchema, {
        end_user_statement_net: { PLN: minorOrNull(get("end_user_PLN")), EUR: minorOrNull(get("end_user_EUR")) },
        new_customer_max_qty: get("new_customer_max_qty") ? Number(get("new_customer_max_qty")) : null,
      });
    case "legal":
      return check(legalSchema, { docs_approved: get("docs_approved") === "on", terms_version: get("terms_version") || "draft-1" });
    case "notification_emails": {
      const emails = (name: string) => list(get(name)).filter((e) => z.email().safeParse(e).success);
      return { ok: true, value: { orders: emails("orders"), verification: emails("verification"), rfq: emails("rfq"), withdrawals: emails("withdrawals") } };
    }
  }
}
