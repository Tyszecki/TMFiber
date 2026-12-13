import { describe, expect, it } from "vitest";
import { groupSpools } from "@/components/thread/groups";
import type { SpoolData } from "@/components/thread/thread-home";

const spool = (km: number, diameterMm: number, heightMm: number): SpoolData => ({
  id: `p${km}`,
  sku: `SP-${km}K`,
  km,
  name: `${km} km`,
  slug: `${km}`,
  weightKg: null,
  diameterMm,
  heightMm,
  stockQty: 0,
  allowPreorder: true,
  leadTimeOverride: null,
  tiers: [],
});

describe("groupSpools (home page range cards)", () => {
  it("groups consecutive lengths by housing size and keeps at most four cards", () => {
    const spools = [
      spool(90, 192, 368),
      spool(1, 75, 205),
      spool(3, 75, 205),
      spool(5, 121, 246),
      spool(10, 121, 246),
      spool(20, 147, 276),
      spool(40, 156, 362),
      spool(60, 156, 362),
    ];
    const groups = groupSpools(spools);
    expect(groups.map((g) => [g.from, g.to])).toEqual([
      [1, 3],
      [5, 10],
      [20, 20],
      [40, 90],
    ]);
  });

  it("returns no groups for an empty catalog", () => {
    expect(groupSpools([])).toEqual([]);
  });
});
