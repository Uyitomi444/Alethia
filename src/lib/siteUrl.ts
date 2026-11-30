import type { NextRequest } from "next/server";

/**
 * Public origin used in emails and redirects. In production this comes from NEXT_PUBLIC_SITE_URL,
 * or Vercel's VERCEL_PROJECT_PRODUCTION_URL — never from the request's Host header (client-controlled).
 */
export function siteUrl(request?: NextRequest): string {
  const configured = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/+$/, "");
  if (configured) return configured;
  // On Vercel, the project's production domain is provided by the platform (not by the client).
  const vercelProd = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  if (vercelProd) return `https://${vercelProd}`;
  if (process.env.NODE_ENV === "production") {
    throw new Error("NEXT_PUBLIC_SITE_URL is not set");
  }
  return request?.nextUrl.origin ?? "http://localhost:3000";
}
