import { describe, expect, it } from "vitest";
import { DIAGRAM_LINKS, DIAGRAM_NODES, guideKind, highlightedNodes } from "@/lib/catalog/product-guide";

describe("guideKind", () => {
  it.each([
    [{ type: "spool", sku: "SP-25K" }, "spool"],
    [{ type: "module", sku: "MOD-SKY" }, "sky"],
    [{ type: "module", sku: "MOD-GND" }, "ground"],
    [{ type: "kit", sku: "KIT-25K" }, "kit"],
    [{ type: "accessory", sku: "CASE-3D" }, "accessory"],
    [{ type: "module", sku: "MOD-X" }, null],
  ])("%o → %s", (p, kind) => expect(guideKind(p)).toBe(kind));

  it("highlights the parts a kit contains", () => {
    expect(highlightedNodes("kit")).toEqual(["ground", "spool", "sky"]);
    expect(DIAGRAM_LINKS).toHaveLength(DIAGRAM_NODES.length - 1);
  });
});
