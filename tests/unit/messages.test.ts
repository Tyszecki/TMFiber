import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { locales } from "@/i18n/routing";

type Json = { [key: string]: Json | string };

function flatten(obj: Json, prefix = ""): Record<string, string> {
  return Object.entries(obj).reduce<Record<string, string>>((acc, [key, value]) => {
    const path = prefix ? `${prefix}.${key}` : key;
    if (typeof value === "string") acc[path] = value;
    else Object.assign(acc, flatten(value, path));
    return acc;
  }, {});
}

function load(locale: string) {
  return flatten(JSON.parse(readFileSync(join(process.cwd(), "messages", `${locale}.json`), "utf8")));
}

/** ICU placeholders such as {count} or {min}; plural branch bodies are ignored. */
function placeholders(message: string) {
  return [...message.matchAll(/\{(\w+)(?=[,}])/g)].map((m) => m[1]).sort();
}

describe("translation files", () => {
  const reference = load("pl");

  it.each(locales.filter((l) => l !== "pl"))("%s has exactly the same keys as pl", (locale) => {
    const messages = load(locale);
    expect(Object.keys(messages).sort()).toEqual(Object.keys(reference).sort());
  });

  it.each(locales)("%s uses the same placeholders as pl and has no empty strings", (locale) => {
    const messages = load(locale);
    for (const [key, value] of Object.entries(messages)) {
      expect(value.trim(), key).not.toBe("");
      expect([...new Set(placeholders(value))], key).toEqual([...new Set(placeholders(reference[key] ?? ""))]);
    }
  });

  it.each(locales)("%s contains no exclamation marks (tone of voice)", (locale) => {
    for (const [key, value] of Object.entries(load(locale))) {
      expect(value.includes("!"), key).toBe(false);
    }
  });
});
