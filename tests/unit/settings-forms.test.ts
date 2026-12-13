import { describe, expect, it } from "vitest";
import { buildSettingValue, formatRateLines, parseRateLines } from "@/lib/admin/settings-forms";

const form = (fields: Record<string, string | string[]>) => ({
  get: (n: string) => (Array.isArray(fields[n]) ? (fields[n] as string[])[0] : ((fields[n] as string) ?? "")),
  getAll: (n: string) => (Array.isArray(fields[n]) ? (fields[n] as string[]) : fields[n] ? [fields[n] as string] : []),
});
const build = (key: Parameters<typeof buildSettingValue>[0], f: Record<string, string | string[]>) => {
  const { get, getAll } = form(f);
  return buildSettingValue(key, get, getAll);
};

describe("settings forms", () => {
  it("parses and formats shipping rate lines", () => {
    const rates = parseRateLines("5; 25,00; 6.00\n30;49;12");
    expect(rates).toEqual([
      { max_weight_kg: 5, net: { PLN: 2500, EUR: 600 } },
      { max_weight_kg: 30, net: { PLN: 4900, EUR: 1200 } },
    ]);
    expect(formatRateLines(rates)).toBe("5; 25.00; 6.00\n30; 49.00; 12.00");
  });

  it("builds shipping settings with zones and turns off the test flag", () => {
    const r = build("shipping", { zone: ["PL", "EU1"], countries_PL: "PL", rates_PL: "5;25;6", countries_EU1: "de, cz", rates_EU1: "5;79;19", free_PLN: "", free_EUR: "" });
    expect(r).toEqual({
      ok: true,
      value: {
        zones: { PL: ["PL"], EU1: ["DE", "CZ"] },
        rates: { PL: [{ max_weight_kg: 5, net: { PLN: 2500, EUR: 600 } }], EU1: [{ max_weight_kg: 5, net: { PLN: 7900, EUR: 1900 } }] },
        free_shipping_threshold_net: null,
        is_test_data: false,
      },
    });
  });

  it("never allows Russia or Belarus in allowed countries", () => {
    expect(build("allowed_countries", { country: ["PL", "RU", "BY", "UA"] })).toEqual({ ok: true, value: ["PL", "UA"] });
  });

  it("adds extra whitelisted countries typed as codes", () => {
    expect(build("allowed_countries", { country: ["PL"], country_extra: "cn, CH;ru  xyz" })).toEqual({ ok: true, value: ["PL", "CN", "CH"] });
  });

  it("validates lead time and VAT rates", () => {
    expect(build("lead_time_days", { min: "28", max: "21" }).ok).toBe(false);
    expect(build("lead_time_days", { min: "14", max: "21" })).toEqual({ ok: true, value: { min: 14, max: 21 } });
    expect(build("vat", { domestic_rate: "23", standard_rates: "DE=19\nFI=25,5" })).toMatchObject({
      ok: true,
      value: { domestic_rate: 23, standard_rates: { DE: 19, FI: 25.5 } },
    });
  });

  it("builds company data and filters invalid notification e-mails", () => {
    expect(build("company", { legal_name: "TMFiber", street: "A 1", postal_code: "00-001", city: "Warszawa", country: "pl", phones: "+48 1\n+48 2", email: "kontakt@example.com", complaints_email: "reklamacje@example.com", whatsapp: "+48 514 259 564", telegram: "" })).toMatchObject({
      ok: true,
      value: { legal_name: "TMFiber", address: { country: "PL" }, phones: ["+48 1", "+48 2"], email: "kontakt@example.com", complaints_email: "reklamacje@example.com", whatsapp: "+48 514 259 564", telegram: null },
    });
    expect(build("notification_emails", { orders: "a@b.pl, nope", verification: "", rfq: "", withdrawals: "" })).toEqual({
      ok: true,
      value: { orders: ["a@b.pl"], verification: [], rfq: [], withdrawals: [] },
    });
  });
});
