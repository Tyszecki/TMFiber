/** Brand name shown in the logo and metadata. Can be overridden with NEXT_PUBLIC_BRAND_NAME. */
export const BRAND_NAME = process.env.NEXT_PUBLIC_BRAND_NAME?.trim() || "TMFiber";

export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL?.trim() || "http://localhost:3000").replace(
  /\/$/,
  "",
);
