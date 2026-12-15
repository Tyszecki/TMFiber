import { describe, expect, it } from "vitest";
import { cookieDomains, gaCookieNames, gaMeasurementId, parseConsent } from "@/lib/analytics/consent";

describe("gaMeasurementId", () => {
  it("accepts GA4 measurement IDs", () => {
    expect(gaMeasurementId("G-ABC123XYZ9")).toBe("G-ABC123XYZ9");
    expect(gaMeasurementId("  g-abc123xyz9 ")).toBe("G-ABC123XYZ9");
  });
  it("rejects empty, legacy and malformed values", () => {
    expect(gaMeasurementId(undefined)).toBeNull();
    expect(gaMeasurementId("")).toBeNull();
    expect(gaMeasurementId("UA-12345-1")).toBeNull();
    expect(gaMeasurementId("G-<script>")).toBeNull();
  });
});

describe("parseConsent", () => {
  it("keeps only known choices", () => {
    expect(parseConsent("granted")).toBe("granted");
    expect(parseConsent("denied")).toBe("denied");
    expect(parseConsent("yes")).toBeNull();
    expect(parseConsent(null)).toBeNull();
  });
});

describe("gaCookieNames", () => {
  it("finds only Google Analytics cookies", () => {
    expect(gaCookieNames("NEXT_LOCALE=pl; _ga=GA1.1.1; _ga_ABC123=GS1; _gid=1; sb-x-auth-token=t; _gat=1")).toEqual([
      "_ga",
      "_ga_ABC123",
      "_gid",
      "_gat",
    ]);
    expect(gaCookieNames("")).toEqual([]);
  });
});

describe("cookieDomains", () => {
  it("lists the host and its parent domains", () => {
    expect(cookieDomains("www.tmfiber.pl")).toEqual(["www.tmfiber.pl", ".tmfiber.pl", ".www.tmfiber.pl"]);
    expect(cookieDomains("localhost")).toEqual(["localhost", ".localhost"]);
  });
});
