import type { NextRequest } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

/** Client IP as seen by Vercel / a trusted proxy. */
export function clientIp(request: NextRequest): string {
  return (
    request.headers.get("x-real-ip")?.trim() ||
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    "unknown"
  );
}

/**
 * Count one request against a fixed window. Returns true if allowed.
 * Fails OPEN on database errors (logged) so an outage of the limiter never blocks officers,
 * except where `failClosed` is set.
 */
export async function allowRequest(
  bucket: string,
  key: string,
  maxHits: number,
  windowSeconds: number,
  { failClosed = false }: { failClosed?: boolean } = {}
): Promise<boolean> {
  const { data, error } = await createAdminClient().rpc("rate_limit_hit", {
    p_bucket: bucket,
    p_key: key,
    p_max_hits: maxHits,
    p_window_seconds: windowSeconds,
  });
  if (error) {
    console.error(`Rate limiter error (${bucket}):`, error.message);
    return !failClosed;
  }
  return data === true;
}
