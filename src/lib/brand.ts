/** Brand name shown in the logo and metadata. TODO(owner): set NEXT_PUBLIC_BRAND_NAME. */
export const BRAND_NAME = process.env.NEXT_PUBLIC_BRAND_NAME?.trim() || "MARKA";

export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL?.trim() || "http://localhost:3000").replace(
  /\/$/,
  "",
);
