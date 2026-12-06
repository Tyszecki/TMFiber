import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim().replace(/\/$/, "");

const nextConfig: NextConfig = {
  images: {
    // Product photos are served from the public Supabase Storage bucket.
    remotePatterns: supabaseUrl ? [new URL(`${supabaseUrl}/storage/v1/object/public/**`)] : [],
  },
  cacheComponents: true,
  partialPrefetching: true,
  poweredByHeader: false,
  // Fonts read from disk by the proforma PDF renderer.
  outputFileTracingIncludes: { "/**": ["./src/lib/pdf/fonts/*.woff"] },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

const withNextIntl = createNextIntlPlugin();
export default withNextIntl(nextConfig);
