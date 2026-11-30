import type { NextRequest } from "next/server";

/**
 * Public origin used in emails and redirects. In production this MUST come from
 * NEXT_PUBLIC_SITE_URL (never from the request's Host header, which a client controls).
 */
export function siteUrl(request?: NextRequest): string {
  const configured = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/+$/, "");
  if (configured) return configured;
  if (process.env.NODE_ENV === "production") {
    throw new Error("NEXT_PUBLIC_SITE_URL is not set");
  }
  return request?.nextUrl.origin ?? "http://localhost:3000";
}
