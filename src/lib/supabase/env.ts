/** Supabase connection settings from the environment (see .env.example). */
export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim().replace(/\/$/, "") ?? "";
export const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim() ?? "";

export function isSupabaseConfigured() {
  return Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);
}

let warned = false;
/** Logs once that the database is not configured (the site then renders an empty catalog). */
export function warnSupabaseMissing() {
  if (warned) return;
  warned = true;
  console.warn(
    "[supabase] NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_ANON_KEY are not set – catalog data is empty.",
  );
}

/** Public URL of a file in a public Storage bucket. */
export function publicStorageUrl(bucket: "product-images" | "product-documents", path: string) {
  const encoded = path.split("/").map(encodeURIComponent).join("/");
  return `${SUPABASE_URL}/storage/v1/object/public/${bucket}/${encoded}`;
}
