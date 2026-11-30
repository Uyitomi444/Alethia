import type { CookieOptionsWithName } from "@supabase/ssr";

/**
 * Supabase session cookies. The browser never talks to Supabase directly in this app
 * (all access goes through our API routes), so the cookies can be HttpOnly.
 */
export const supabaseCookieOptions: CookieOptionsWithName = {
  path: "/",
  sameSite: "lax",
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
};
