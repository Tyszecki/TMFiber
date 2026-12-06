import "server-only";
import { clientIp } from "./rate-limit.server";

export function turnstileSiteKey() {
  return process.env.TURNSTILE_SITE_KEY?.trim() || null;
}

/**
 * Cloudflare Turnstile verification. When TURNSTILE_SECRET_KEY is not configured the check is
 * skipped (forms keep working; the database rate limit still applies).
 */
export async function verifyTurnstile(token: string | null | undefined): Promise<boolean> {
  const secret = process.env.TURNSTILE_SECRET_KEY?.trim();
  if (!secret) return true;
  if (!token) return false;
  try {
    const body = new URLSearchParams({ secret, response: token, remoteip: await clientIp() });
    const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      body,
      signal: AbortSignal.timeout(8000),
    });
    const json = (await res.json()) as { success?: boolean };
    return json.success === true;
  } catch {
    return false;
  }
}
