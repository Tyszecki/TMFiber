import { describe, expect, it } from "vitest";
import { isE2EMode } from "@/lib/testing/e2e-mode";

describe("e2e test mode", () => {
  it("is active only when requested and never in the production shop", () => {
    expect(isE2EMode({})).toBe(false);
    expect(isE2EMode({ E2E_TEST_MODE: "1" })).toBe(true);
    expect(isE2EMode({ E2E_TEST_MODE: "1", VERCEL_ENV: "production" })).toBe(false);
    expect(isE2EMode({ E2E_TEST_MODE: "1", SHOP_ENV: "production" })).toBe(false);
  });
});
