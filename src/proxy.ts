import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { supabaseCookieOptions } from "@/lib/supabase/cookieOptions";
import type { Database, UserRole } from "@/lib/supabase/types";

const ROLE_PERMISSIONS: Record<string, UserRole[]> = {
  "/psychiatrist": ["psychiatrist"],
  "/agency": ["agency_admin"],
  "/proctor": ["proctor"],
};

const ROLE_HOME: Record<UserRole, string> = {
  proctor: "/proctor",
  psychiatrist: "/psychiatrist",
  agency_admin: "/agency",
};

/** Paths where the Supabase session must be read/refreshed before the route runs. */
function needsSession(pathname: string) {
  return (
    Object.keys(ROLE_PERMISSIONS).some((p) => pathname === p || pathname.startsWith(`${p}/`)) ||
    pathname.startsWith("/certificates/") ||
    pathname === "/auth/set-password" ||
    (pathname.startsWith("/api/") &&
      !pathname.startsWith("/api/verify/") &&
      !pathname.startsWith("/api/officer-station/") &&
      pathname !== "/api/auth/login" &&
      pathname !== "/api/auth/reset-password")
  );
}

function originOf(url: string | undefined) {
  try {
    return url ? new URL(url).origin : null;
  } catch {
    return null;
  }
}

function contentSecurityPolicy(nonce: string) {
  const isDev = process.env.NODE_ENV === "development";
  const supabase = originOf(process.env.NEXT_PUBLIC_SUPABASE_URL);
  const sentry = originOf(process.env.NEXT_PUBLIC_SENTRY_DSN);
  return [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${isDev ? " 'unsafe-eval'" : ""}`,
    // React/Tailwind use style attributes; nonces cannot cover those.
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob:",
    "font-src 'self'",
    // Camera preview (blob:) and signed voice-recording URLs from Supabase Storage.
    `media-src 'self' blob:${supabase ? ` ${supabase}` : ""}`,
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

  let response = NextResponse.next({ request: { headers: requestHeaders } });
  const finish = (res: NextResponse) => {
    if (csp) res.headers.set("Content-Security-Policy", csp);
    return res;
  };

  if (!needsSession(pathname)) return finish(response);

  const supabase = createServerClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookieOptions: supabaseCookieOptions,
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          // Propagate refreshed tokens to the downstream route AND the browser.
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          requestHeaders.set("cookie", request.cookies.toString());
          response = NextResponse.next({ request: { headers: requestHeaders } });
          cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
        },
      },
    }
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();

  // API routes do their own role checks; the proxy only refreshes the session.
  if (isApi) return finish(response);

  // Full certificate documents: logged-out visitors go to the public status page.
  // (Role/agency checks are enforced by /api/certificates/[certId].)
  if (pathname.startsWith("/certificates/") && !user) {
    const url = request.nextUrl.clone();
    url.pathname = "/verify";
    url.search = "";
    url.searchParams.set("code", decodeURIComponent(pathname.slice("/certificates/".length)));
    return NextResponse.redirect(url);
  }

  for (const [prefix, allowedRoles] of Object.entries(ROLE_PERMISSIONS)) {
    if (pathname !== prefix && !pathname.startsWith(`${prefix}/`)) continue;

    if (!user) {
      const url = request.nextUrl.clone();
      url.pathname = "/auth";
      url.search = "";
      url.searchParams.set("redirect", pathname);
      return NextResponse.redirect(url);
    }

    const { data: profile } = await supabase
      .from("profiles")
      .select("role, active")
      .eq("id", user.id)
      .maybeSingle();

    if (!profile || !profile.active) {
      const url = request.nextUrl.clone();
      url.pathname = "/auth";
      url.search = "";
      return NextResponse.redirect(url);
    }

    const role = profile.role as UserRole;
    if (!allowedRoles.includes(role)) {
      const url = request.nextUrl.clone();
      url.pathname = ROLE_HOME[role] || "/";
      url.search = "";
      return NextResponse.redirect(url);
    }
  }

  return finish(response);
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
