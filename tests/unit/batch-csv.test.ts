import { describe, expect, it } from "vitest";
import { batchCsv } from "@/lib/admin/batch-data.server";
import { sumBySku } from "@/lib/admin/queries.server";

describe("supplier batch export", () => {
  it("sums quantities per SKU", () => {
    expect(
      sumBySku([
        { sku: "SP-25K", name_snapshot: "Spool 25", qty: 2 },
        { sku: "MOD-SKY", name_snapshot: "Sky", qty: 1 },
        { sku: "SP-25K", name_snapshot: "Spool 25", qty: 3 },
      ]),
    ).toEqual([
      { sku: "MOD-SKY", name: "Sky", qty: 1 },
      { sku: "SP-25K", name: "Spool 25", qty: 5 },
    ]);
  });

  it("produces an Excel-friendly CSV with escaped quotes", () => {
    const csv = batchCsv([{ sku: "SP-25K", name: 'Spool "25"', qty: 5 }], "urgent");
    expect(csv.startsWith("﻿")).toBe(true);
    expect(csv).toContain('"SP-25K";"Spool ""25""";"5";"urgent"');
  });
});
