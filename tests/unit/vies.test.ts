import { describe, expect, it, vi } from "vitest";
import { checkVatNumber, normalizeVatId } from "@/lib/vies";

const respond = (body: unknown, status = 200) =>
  vi.fn(async () => new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } }));

describe("normalizeVatId", () => {
  it("strips spaces, punctuation and the country prefix; uses EL for Greece", () => {
    expect(normalizeVatId("DE", "de 123-456.789")).toEqual({ countryCode: "DE", vatNumber: "123456789" });
    expect(normalizeVatId("GR", "EL094259216")).toEqual({ countryCode: "EL", vatNumber: "094259216" });
    expect(normalizeVatId("FR", "FRXX999999999")).toEqual({ countryCode: "FR", vatNumber: "XX999999999" });
  });
});

describe("checkVatNumber", () => {
  it("returns valid with the consultation number", async () => {
    const fetchImpl = respond({ valid: true, requestIdentifier: "WAPIAAAA123", name: "ACME GMBH", address: "---" });
    const r = await checkVatNumber("DE", "DE123456789", { fetchImpl, requester: { countryCode: "PL", vatNumber: "1234567890" } });
    expect(r).toEqual({ status: "valid", countryCode: "DE", vatNumber: "123456789", requestIdentifier: "WAPIAAAA123", name: "ACME GMBH", address: null });
    const sent = JSON.parse((fetchImpl.mock.calls[0] as unknown as [string, RequestInit])[1].body as string);
    expect(sent).toEqual({ countryCode: "DE", vatNumber: "123456789", requesterMemberStateCode: "PL", requesterNumber: "1234567890" });
  });

  it("returns invalid", async () => {
    expect((await checkVatNumber("DE", "123", { fetchImpl: respond({ valid: false }) })).status).toBe("invalid");
    expect(
      (await checkVatNumber("DE", "123", { fetchImpl: respond({ actionSucceed: false, errorWrappers: [{ error: "INVALID_INPUT" }] }, 400) })).status,
    ).toBe("invalid");
    expect((await checkVatNumber("DE", "!!", { fetchImpl: respond({}) })).status).toBe("invalid");
  });

  it("returns unavailable when the member state service is down or the network fails", async () => {
    const down = await checkVatNumber("DE", "123456789", {
      fetchImpl: respond({ actionSucceed: false, errorWrappers: [{ error: "MS_UNAVAILABLE" }] }, 500),
    });
    expect(down).toMatchObject({ status: "unavailable", reason: "MS_UNAVAILABLE" });
    const network = await checkVatNumber("DE", "123456789", {
      fetchImpl: vi.fn(async () => {
        throw new TypeError("fetch failed");
      }),
    });
    expect(network.status).toBe("unavailable");
  });
});
