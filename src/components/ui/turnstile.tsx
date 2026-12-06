"use client";

import Script from "next/script";

/** Cloudflare Turnstile widget; renders nothing when no site key is configured. */
export function Turnstile({ siteKey }: { siteKey: string | null }) {
  if (!siteKey) return null;
  return (
    <>
      <Script src="https://challenges.cloudflare.com/turnstile/v0/api.js" async defer />
      <div className="cf-turnstile" data-sitekey={siteKey} data-theme="dark" data-response-field-name="turnstileToken" />
    </>
  );
}
