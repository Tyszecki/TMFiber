const EXTRA: Record<string, string> = { ł: "l", Ł: "l", ß: "ss", æ: "ae", ø: "o", å: "a", đ: "d" };

/** URL slug from a product name: lower-case ASCII letters, digits and single hyphens (e.g. "Szpula 25 km" → "szpula-25-km"). */
export function slugify(text: string): string {
  return text
    .replace(/[łŁßæøåđ]/g, (c) => EXTRA[c] ?? c)
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 120)
    .replace(/-+$/g, "");
}
