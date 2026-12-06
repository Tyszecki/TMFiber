import { describe, expect, it } from "vitest";
import { localizedText, pickDocuments, pickTranslation } from "@/lib/catalog/localize";

describe("pickTranslation", () => {
  const rows = [
    { locale: "pl", name: "Szpula" },
    { locale: "en", name: "Spool" },
  ];
  it("prefers the requested locale, then English, then Polish", () => {
    expect(pickTranslation(rows, "pl")?.name).toBe("Szpula");
    expect(pickTranslation(rows, "de")?.name).toBe("Spool");
    expect(pickTranslation([rows[0]], "fi")?.name).toBe("Szpula");
    expect(pickTranslation([], "fi")).toBeNull();
  });
});

describe("localizedText", () => {
  it("handles strings, maps and missing values", () => {
    expect(localizedText("25 km", "de")).toBe("25 km");
    expect(localizedText({ pl: "Długość", en: "Length" }, "it")).toBe("Length");
    expect(localizedText({ fi: "Pituus" }, "de")).toBe("Pituus");
    expect(localizedText(null, "pl")).toBeNull();
  });
});

describe("pickDocuments", () => {
  const docs = [
    { kind: "datasheet", locale: "en", path: "ds-en" },
    { kind: "datasheet", locale: "de", path: "ds-de" },
    { kind: "ce_declaration", locale: null, path: "ce" },
    { kind: "manual", locale: "pl", path: "man-pl" },
  ];
  it("picks the best file per kind", () => {
    expect(pickDocuments(docs, "de").map((d) => d.path)).toEqual(["ds-de", "ce", "man-pl"]);
    expect(pickDocuments(docs, "fr").map((d) => d.path)).toEqual(["ds-en", "ce", "man-pl"]);
  });
});
