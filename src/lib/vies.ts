import { vatPrefixForCountry } from "@/lib/countries";
import { isE2EMode } from "@/lib/testing/e2e-mode";

/**
 * EU VIES REST API (official, free). Verified 2026-12-06:
 *   POST https://ec.europa.eu/taxation_customs/vies/rest-api/check-vat-number
 *   body {countryCode, vatNumber, requesterMemberStateCode?, requesterNumber?}
 *   200 → {valid, requestIdentifier, name, address, ...}
 *   errors → {actionSucceed: false, errorWrappers: [{error: "INVALID_INPUT" | "MS_UNAVAILABLE" | ...}]}
 */
export const VIES_ENDPOINT = "https://ec.europa.eu/taxation_customs/vies/rest-api/check-vat-number";

export type ViesResult =
  | { status: "valid"; countryCode: string; vatNumber: string; requestIdentifier: string | null; name: string | null; address: string | null }
  | { status: "invalid"; countryCode: string; vatNumber: string }
  | { status: "unavailable"; countryCode: string; vatNumber: string; reason: string };

/** Splits user input like "DE 123 456 789" or "123456789" into VIES country code + number. */
export function normalizeVatId(country: string, raw: string): { countryCode: string; vatNumber: string } {
  const countryCode = vatPrefixForCountry(country);
  let vatNumber = raw.toUpperCase().replace(/[^A-Z0-9]/g, "");
  if (vatNumber.startsWith(countryCode)) vatNumber = vatNumber.slice(countryCode.length);
  return { countryCode, vatNumber };
}

const clean = (v: unknown) => (typeof v === "string" && v.trim() && v.trim() !== "---" ? v.trim() : null);

export async function checkVatNumber(
  country: string,
  rawVatId: string,
  options: { requester?: { countryCode: string; vatNumber: string } | null; fetchImpl?: typeof fetch; timeoutMs?: number } = {},
): Promise<ViesResult> {
  const { countryCode, vatNumber } = normalizeVatId(country, rawVatId);
  if (!/^[A-Z0-9]{2,14}$/.test(vatNumber)) return { status: "invalid", countryCode, vatNumber };
  if (isE2EMode() && vatNumber.startsWith("E2E")) {
    return { status: "valid", countryCode, vatNumber, requestIdentifier: "E2E", name: "E2E Test GmbH", address: null };
  }

  const body: Record<string, string> = { countryCode, vatNumber };
  if (options.requester?.vatNumber) {
    body.requesterMemberStateCode = options.requester.countryCode;
    body.requesterNumber = options.requester.vatNumber;
  }

  try {
    const res = await (options.fetchImpl ?? fetch)(VIES_ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(options.timeoutMs ?? 10000),
      cache: "no-store",
    });
    const json = (await res.json().catch(() => null)) as Record<string, unknown> | null;
    if (!json) return { status: "unavailable", countryCode, vatNumber, reason: `HTTP ${res.status}` };

    if (json.actionSucceed === false) {
      const error = (json.errorWrappers as { error?: string }[] | undefined)?.[0]?.error ?? "UNKNOWN";
      if (error === "INVALID_INPUT") return { status: "invalid", countryCode, vatNumber };
      return { status: "unavailable", countryCode, vatNumber, reason: error };
    }
    if (json.valid === true) {
      return {
        status: "valid",
        countryCode,
        vatNumber,
        requestIdentifier: clean(json.requestIdentifier),
        name: clean(json.name),
        address: clean(json.address),
      };
    }
    if (json.valid === false) return { status: "invalid", countryCode, vatNumber };
    return { status: "unavailable", countryCode, vatNumber, reason: "UNEXPECTED_RESPONSE" };
  } catch (error) {
    return { status: "unavailable", countryCode, vatNumber, reason: (error as Error).name || "NETWORK" };
  }
}
