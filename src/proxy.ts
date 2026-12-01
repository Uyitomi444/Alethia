import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { SESSION_COOKIE, ROLE_HOME, userFromToken } from "@/lib/auth";
import type { Role } from "@/lib/data/store";

const PORTALS: Record<string, Role> = {
  "/psychiatrist": "psychiatrist",
  "/agency": "agency",
  "/proctor": "proctor",
};

function originOf(url: string | undefined) {
  try {
    return url ? new URL(url).origin : null;
  } catch {
    return null;
  }
}

function contentSecurityPolicy(nonce: string) {
  const isDev = process.env.NODE_ENV === "development";
  const sentry = originOf(process.env.NEXT_PUBLIC_SENTRY_DSN);
  return [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${isDev ? " 'unsafe-eval'" : ""}`,
    // React/Tailwind use style attributes; nonces cannot cover those.
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob:",
    "font-src 'self'",
    // Camera preview and recordings (blob:), stored files from /api/files.
    "media-src 'self' blob:",
    `connect-src 'self'${sentry ? ` ${sentry}` : ""}`,
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
    ...(isDev ? [] : ["upgrade-insecure-requests"]),
  ].join("; ");
}

export async function proxy(request: NextRequest) {
  const pathname = request.nextUrl.pathname;
  const isApi = pathname.startsWith("/api/");

  // Per-request nonce for the CSP (pages only; API responses are JSON).
  const nonce = isApi ? null : Buffer.from(crypto.randomUUID()).toString("base64");
  const csp = nonce ? contentSecurityPolicy(nonce) : null;
  const requestHeaders = new Headers(request.headers);
  if (nonce && csp) {
    requestHeaders.set("x-nonce", nonce);
    requestHeaders.set("Content-Security-Policy", csp);
  }
  const finish = (res: NextResponse) => {
    if (csp) res.headers.set("Content-Security-Policy", csp);
    return res;
  };
  const redirect = (to: string, params: Record<string, string> = {}) => {
    const url = request.nextUrl.clone();
    url.pathname = to;
    url.search = "";
    for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v);
    return finish(NextResponse.redirect(url));
  };

  // Portals: logged-out users go to sign-in; other roles go to their own portal.
  // API routes check roles themselves.
  if (!isApi) {
    const prefix = Object.keys(PORTALS).find((p) => pathname === p || pathname.startsWith(`${p}/`));
    if (prefix) {
      const user = await userFromToken(request.cookies.get(SESSION_COOKIE)?.value);
      if (!user) return redirect("/auth", { redirect: pathname });
      if (user.role !== PORTALS[prefix]) return redirect(ROLE_HOME[user.role]);
    }
  }

  return finish(NextResponse.next({ request: { headers: requestHeaders } }));
}

export const config = {
  matcher: [
    {
      // Everything except Next static assets and files in /public.
      source: "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:png|jpg|jpeg|svg|webp|ico|txt|xml)$).*)",
      missing: [
        { type: "header", key: "next-router-prefetch" },
        { type: "header", key: "purpose", value: "prefetch" },
      ],
    },
  ],
};
