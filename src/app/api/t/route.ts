import { createHash } from "node:crypto";
import { beaconSchema, isBot, toAnalyticsRow } from "@/lib/analytics/event";
import { SITE_URL } from "@/lib/brand";
import { createAdminClient, isAdminConfigured } from "@/lib/supabase/admin";

const noContent = () => new Response(null, { status: 204 });

/**
 * Tracking beacon for the admin statistics. Cookie-less: the visitor id is a hash of IP, browser,
 * day and a server secret, so it changes every day and the IP address is never stored.
 */
export async function POST(req: Request) {
  const ua = req.headers.get("user-agent") ?? "";
  if (isBot(ua) || !isAdminConfigured()) return noContent();
  const raw = await req.text();
  if (raw.length > 2000) return noContent();
  let json: unknown;
  try {
    json = JSON.parse(raw);
  } catch {
    return noContent();
  }
  const parsed = beaconSchema.safeParse(json);
  if (!parsed.success) return noContent();

  const ip = (req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim() || req.headers.get("x-real-ip") || "";
  const secret = process.env.ANALYTICS_SALT || process.env.SUPABASE_SERVICE_ROLE_KEY || "";
  const day = new Date().toISOString().slice(0, 10);
  const visitor = createHash("sha256").update(`${secret}|${day}|${ip}|${ua}`).digest("hex").slice(0, 16);
  const ownHosts = [new URL(req.url).hostname, new URL(SITE_URL).hostname, "tmfiber.pl", "tmfiber.eu", "tmfiber.vercel.app"];
  const row = toAnalyticsRow(parsed.data, { userAgent: ua, country: req.headers.get("x-vercel-ip-country"), visitor, ownHosts });
  if (!row) return noContent();

  const supabase = createAdminClient();
  const { error } = await supabase.from("analytics_events").insert(row);
  if (error) console.error("[analytics] insert failed", error.message);
  // Housekeeping: about once per 500 page views remove statistics older than 13 months.
  else if (Math.random() < 0.002) await supabase.rpc("analytics_prune");
  return noContent();
}
