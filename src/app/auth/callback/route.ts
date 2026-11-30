import { NextRequest, NextResponse } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";
import { siteUrl } from "@/lib/siteUrl";

const ALLOWED_TYPES: EmailOtpType[] = ["recovery", "invite", "email", "signup", "email_change"];
const ALLOWED_NEXT = ["/auth/set-password", "/auth"];

/**
 * Landing point for links in Supabase auth emails (password reset, staff invite).
 * Email templates link here with ?token_hash=…&type=…&next=… ; we verify the one-time
 * token server-side, which sets the session cookies, then redirect.
 */
export async function GET(request: NextRequest) {
  const base = siteUrl(request);
  const params = request.nextUrl.searchParams;
  const tokenHash = params.get("token_hash");
  const type = params.get("type") as EmailOtpType | null;
  const code = params.get("code");
  const nextParam = params.get("next") ?? "/auth/set-password";
  const next = ALLOWED_NEXT.includes(nextParam) ? nextParam : "/auth/set-password";

  const supabase = await createClient();
  let ok = false;
  if (tokenHash && type && ALLOWED_TYPES.includes(type)) {
    const { error } = await supabase.auth.verifyOtp({ type, token_hash: tokenHash });
    ok = !error;
    if (error) console.warn("Auth callback verifyOtp failed:", error.message);
  } else if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    ok = !error;
    if (error) console.warn("Auth callback code exchange failed:", error.message);
  }

  return NextResponse.redirect(ok ? `${base}${next}` : `${base}/auth?notice=link_invalid`);
}
