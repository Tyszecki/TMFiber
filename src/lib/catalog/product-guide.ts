/** Which "who it is for / compatibility / connection diagram" texts a product gets (pure, unit-tested). */
export type GuideKind = "spool" | "sky" | "ground" | "kit" | "accessory";

export function guideKind(product: { type: string; sku: string }): GuideKind | null {
  if (product.type === "spool") return "spool";
  if (product.type === "kit") return "kit";
  if (product.type === "accessory") return "accessory";
  if (product.type === "module") {
    if (/SKY/i.test(product.sku)) return "sky";
    if (/GND|GROUND/i.test(product.sku)) return "ground";
  }
  return null;
}

export const DIAGRAM_NODES = ["operator", "ground", "spool", "sky", "aircraft"] as const;
export type DiagramNode = (typeof DIAGRAM_NODES)[number];

/** Connectors between neighbouring diagram nodes (technical labels, the same in every language). */
export const DIAGRAM_LINKS: readonly string[] = ["BNC · RJ45 · GH1.25-8P", "FC", "FC", "GH1.25-8P · RJ45 · AV"];

/** Diagram nodes that the product itself covers (highlighted). */
export function highlightedNodes(kind: GuideKind): DiagramNode[] {
  switch (kind) {
    case "spool":
    case "accessory":
      return ["spool"];
    case "sky":
      return ["sky"];
    case "ground":
      return ["ground"];
    case "kit":
      return ["ground", "spool", "sky"];
  }
}
