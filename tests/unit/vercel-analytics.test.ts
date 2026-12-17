import { describe, expect, it } from "vitest";
import { stripQuery } from "@/components/analytics/vercel-analytics";

describe("Vercel Analytics beforeSend", () => {
  it("keeps utm parameters and drops the rest", () => {
    const out = stripQuery({ type: "pageview", url: "https://www.tmfiber.pl/pl/zamowienie?session_id=cs_123&utm_source=google#x" });
    expect(out.url).toBe("https://www.tmfiber.pl/pl/zamowienie?utm_source=google");
  });

  it("leaves plain URLs unchanged", () => {
    expect(stripQuery({ type: "pageview", url: "https://www.tmfiber.pl/en/shop" }).url).toBe("https://www.tmfiber.pl/en/shop");
  });
});
