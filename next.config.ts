import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim().replace(/\/$/, "");

const isDev = process.env.NODE_ENV !== "production";
const plausible = process.env.NEXT_PUBLIC_PLAUSIBLE_DOMAIN ? "https://plausible.io" : "";
// Google Analytics 4 (loaded only after cookie consent): script, data collection and the tracking pixel.
const ga = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID?.trim()
  ? {
      script: "https://www.googletagmanager.com",
      connect: "https://*.google-analytics.com https://*.analytics.google.com https://*.googletagmanager.com",
      img: "https://*.google-analytics.com https://*.googletagmanager.com",
    }
  : { script: "", connect: "", img: "" };

/** Content Security Policy. Inline scripts are needed by Next.js hydration (no nonces: pages stay static). */
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""} https://challenges.cloudflare.com ${plausible} ${ga.script}`,
  "style-src 'self' 'unsafe-inline'",
  `img-src 'self' data: blob: ${supabaseUrl ?? ""} ${ga.img}`,
  "font-src 'self'",
  `connect-src 'self' ${supabaseUrl ?? ""} ${plausible} ${ga.connect}${isDev ? " ws: http://localhost:*" : ""}`,
  "frame-src https://challenges.cloudflare.com",
  "form-action 'self' https://checkout.stripe.com",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "object-src 'none'",
]
  .map((d) => d.replace(/\s+/g, " ").trim())
  .join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: csp },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), interest-cohort=()" },
];

const nextConfig: NextConfig = {
  // Portable build: runs on Vercel or any Node.js host (node .next/standalone/server.js).
  output: "standalone",
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
  images: {
    // Product photos are served from the public Supabase Storage bucket.
    remotePatterns: supabaseUrl ? [new URL(`${supabaseUrl}/storage/v1/object/public/**`)] : [],
  },
  cacheComponents: true,
  partialPrefetching: true,
  poweredByHeader: false,
  // Files read from disk at runtime: PDF fonts, legal documents and guides.
  outputFileTracingIncludes: { "/**": ["./src/lib/pdf/fonts/*.woff", "./src/lib/pdf/assets/*.png", "./public/brand/*.png", "./content/legal/**/*.md", "./content/guides/**/*.md"] },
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
