import { describe, expect, it } from "vitest";
import { telegramUrl, whatsappUrl } from "@/lib/contact-channels";
import { buildSpecRows } from "@/lib/catalog/spec-rows";
import { recommendSpool, spoolsByLength } from "@/lib/catalog/spool-guide";

describe("contact channels", () => {
  it("builds messenger links from a formatted number", () => {
    expect(whatsappUrl("+48 514 259 564")).toBe("https://wa.me/48514259564");
    expect(telegramUrl("+48 514-259-564")).toBe("https://t.me/+48514259564");
  });
  it("rejects empty or unusable numbers", () => {
    expect(whatsappUrl(null)).toBeNull();
    expect(whatsappUrl("")).toBeNull();
    expect(telegramUrl("12 34")).toBeNull();
    expect(telegramUrl("1".repeat(16))).toBeNull();
  });
});

describe("spool guide", () => {
  const catalog = [
    { sku: "KIT", type: "kit" as const, lengthKm: 30, sortOrder: 1 },
    { sku: "S30", type: "spool" as const, lengthKm: 30, sortOrder: 9 },
    { sku: "S5", type: "spool" as const, lengthKm: 5, sortOrder: 4 },
    { sku: "S10", type: "spool" as const, lengthKm: 10, sortOrder: 5 },
    { sku: "MOD", type: "module" as const, lengthKm: null, sortOrder: 2 },
  ];
  const spools = spoolsByLength(catalog);
  it("lists only spools, shortest first", () => {
    expect(spools.map((s) => s.sku)).toEqual(["S5", "S10", "S30"]);
  });
  it("recommends the shortest spool not shorter than the distance", () => {
    expect(recommendSpool(spools, 5)?.sku).toBe("S5");
    expect(recommendSpool(spools, 5.1)?.sku).toBe("S10");
    expect(recommendSpool(spools, 12)?.sku).toBe("S30");
  });
  it("returns null for invalid or too long distances", () => {
    expect(recommendSpool(spools, 0)).toBeNull();
    expect(recommendSpool(spools, Number.NaN)).toBeNull();
    expect(recommendSpool(spools, 31)).toBeNull();
  });
});

describe("spec rows", () => {
  const labels = {
    length: "Długość",
    dimensions: "Wymiary",
    weight: "Masa",
    dimension: { diameter: "średnica", height: "wysokość", length: "długość", width: "szerokość" },
  };
  const fmt = (n: number) => new Intl.NumberFormat("pl").format(n);
  it("lists length, catalog specs, dimensions and mass in order", () => {
    const rows = buildSpecRows(
      {
        lengthKm: 30,
        specs: [
          { label: { pl: "Typ światłowodu", en: "Fibre type" }, value: "G.657A2" },
          { label: { en: "Only English" }, value: { en: "x" } },
        ],
        dimensionsMm: { height: 276, diameter: 147 },
        weightKg: 2.85,
      },
      "pl",
      labels,
      fmt,
    );
    expect(rows).toEqual([
      { label: "Długość", value: "30 km" },
      { label: "Typ światłowodu", value: "G.657A2" },
      { label: "Only English", value: "x" },
      { label: "Wymiary", value: "wysokość 276 mm, średnica 147 mm" },
      { label: "Masa", value: "2,85 kg" },
    ]);
  });
  it("skips missing fields", () => {
    expect(buildSpecRows({ lengthKm: null, specs: [], dimensionsMm: null, weightKg: null }, "pl", labels, fmt)).toEqual([]);
  });
});

describe("datasheet text helpers", async () => {
  const { boxLines, markdownToParagraphs } = await import("@/lib/pdf/datasheet");
  it("turns Markdown into plain paragraphs", () => {
    expect(markdownToParagraphs("## Title\n\nLine **bold** and [link](https://x)\nnext line\n\n")).toEqual(["Title", "Line bold and link next line"]);
    expect(markdownToParagraphs(null)).toEqual([]);
  });
  it("strips list markers from the in-the-box text", () => {
    expect(boxLines("- Spool\n* Nozzle\n1. Manual\n\n")).toEqual(["Spool", "Nozzle", "Manual"]);
  });
});
