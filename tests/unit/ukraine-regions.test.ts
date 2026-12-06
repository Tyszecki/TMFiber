import { describe, expect, it } from "vitest";
import { isRestrictedUkrainianRegion } from "@/lib/checkout/ukraine-regions";

describe("isRestrictedUkrainianRegion", () => {
  it.each([
    "Херсонська область",
    "Kherson Oblast",
    "obwód chersoński",
    "Запорізька обл.",
    "Zaporizhzhia",
    "Donetsk",
    "Донецька",
    "Luhansk",
    "Луганська область",
    "Krym",
    "Автономна Республіка Крим",
    "Sevastopol",
    "Melitopol",
    "Сімферополь",
    "Севастополь",
  ])("flags %s", (region) => {
    expect(isRestrictedUkrainianRegion(region)).toBe(true);
  });

  it.each(["Київ", "Kyiv", "Lviv", "Львівська область", "Odesa", "Dnipro", "Харків"])("does not flag %s", (region) => {
    expect(isRestrictedUkrainianRegion(region)).toBe(false);
  });

  it("checks several fields together", () => {
    expect(isRestrictedUkrainianRegion(null, "Mariupol, Donetsk Oblast")).toBe(true);
  });
});
