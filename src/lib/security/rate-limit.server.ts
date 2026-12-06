import "server-only";
import { createHash } from "node:crypto";
import { headers } from "next/headers";
import { createAdminClient } from "@/lib/supabase/admin";

/** Client IP from the proxy headers (Vercel sets x-forwarded-for). */
export async function clientIp(): Promise<string> {
  const h = await headers();
  return h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "unknown";
}

/** Hashed so raw IP addresses are never stored. */
function hashKey(value: string) {
  const salt = process.env.RATE_LIMIT_SALT || process.env.SUPABASE_SERVICE_ROLE_KEY || "dev";
  return createHash("sha256").update(`${salt}:${value}`).digest("hex").slice(0, 32);
}

/**
 * Counts an attempt for `scope` from this client; false when the limit is exceeded.
 * Fails open (returns true) if the database is unreachable, so customers are never locked out by an outage.
 */
export async function allowAttempt(scope: string, max: number, windowSeconds: number, extra = ""): Promise<boolean> {
  try {
    const key = `${scope}:${hashKey((await clientIp()) + extra)}`;
    const { data, error } = await createAdminClient().rpc("hit_rate_limit", {
      p_key: key,
      p_max: max,
      p_window_seconds: windowSeconds,
    });
    if (error) throw error;
    return data !== false;
  } catch (error) {
    console.error("[rate-limit] check failed", (error as Error).message);
    return true;
  }
}
