import { NextRequest, NextResponse } from "next/server";
import { supabaseCookieOptions } from "@/lib/supabase/cookieOptions";
import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { createAdminClient } from "@/lib/supabase/admin";
import { logAuditEvent } from "@/lib/audit";
import type { Database, UserRole } from "@/lib/supabase/types";

const MAX_FAILED_ATTEMPTS = 5;
const LOCKOUT_MINUTES = 15;
const GENERIC_ERROR = "Invalid email or password provided.";

function genericFailure() {
  return NextResponse.json({ success: false, error: GENERIC_ERROR }, { status: 401 });
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => ({}));
    const { email, password } = body as { email?: string; password?: string };

    if (!email || !password) {
      return NextResponse.json(
        { success: false, error: "Email and password are required" },
        { status: 400 }
      );
    }

    const normalizedEmail = email.toLowerCase().trim();
    const ip =
      request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      request.headers.get("x-real-ip") ||
      "127.0.0.1";
    const admin = createAdminClient();

    // 1. Check lockout BEFORE attempting authentication.
    const { data: rateLimit, error: rlErr } = await admin
      .from("auth_rate_limits")
      .select("*")
      .eq("email", normalizedEmail)
      .maybeSingle();

    if (rlErr) {
      console.error("Rate limit lookup failed:", rlErr.message);
      return NextResponse.json({ success: false, error: "Internal server error" }, { status: 500 });
    }

    if (rateLimit?.locked_until && new Date(rateLimit.locked_until).getTime() > Date.now()) {
      await logAuditEvent({
        actorId: null,
        action: "AUTH_LOGIN_BLOCKED_LOCKED",
        entity: "profiles",
        entityId: normalizedEmail,
        metadata: { lockedUntil: rateLimit.locked_until },
        ip,
      });
      return genericFailure();
    }

    // 2. Authenticate, capturing the session cookies Supabase wants to set.
    const pendingCookies: { name: string; value: string; options: CookieOptions }[] = [];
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
            cookiesToSet.forEach((c) => pendingCookies.push(c));
          },
        },
      }
    );

    const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
      email: normalizedEmail,
      password,
    });

    if (authError || !authData.user) {
      // A previous lock that has expired starts a fresh window.
      const lockExpired =
        rateLimit?.locked_until && new Date(rateLimit.locked_until).getTime() <= Date.now();
      const previous = lockExpired ? 0 : rateLimit?.failed_attempts || 0;
      const attempts = previous + 1;
      const isLocked = attempts >= MAX_FAILED_ATTEMPTS;

      const { error: upsertErr } = await admin.from("auth_rate_limits").upsert(
        {
          email: normalizedEmail,
          ip,
          failed_attempts: attempts,
          locked_until: isLocked
            ? new Date(Date.now() + LOCKOUT_MINUTES * 60 * 1000).toISOString()
            : null,
          last_attempt_at: new Date().toISOString(),
        },
        { onConflict: "email" }
      );
      if (upsertErr) console.error("Rate limit upsert failed:", upsertErr.message);

      await logAuditEvent({
        actorId: null,
        action: "AUTH_LOGIN_FAILED",
        entity: "profiles",
        entityId: normalizedEmail,
        metadata: { attempts, locked: isLocked },
        ip,
      });

      return genericFailure();
    }

    const userId = authData.user.id;

    // 3. Role comes from profiles.
    const { data: profile } = await admin
      .from("profiles")
      .select("*")
      .eq("id", userId)
      .maybeSingle();

    if (!profile || !profile.active) {
      await supabase.auth.signOut();
      return NextResponse.json(
        { success: false, error: "Account is not active. Contact your administrator." },
        { status: 403 }
      );
    }

    if (rateLimit) {
      await admin
        .from("auth_rate_limits")
        .update({ failed_attempts: 0, locked_until: null, last_attempt_at: new Date().toISOString() })
        .eq("email", normalizedEmail);
    }

    const roleDestinations: Record<UserRole, string> = {
      proctor: "/proctor",
      psychiatrist: "/psychiatrist",
      agency_admin: "/agency",
    };
    const destination = roleDestinations[profile.role as UserRole] || "/";

    await logAuditEvent({
      actorId: userId,
      action: "AUTH_LOGIN_SUCCESS",
      entity: "profiles",
      entityId: userId,
      metadata: { role: profile.role, destination },
      ip,
    });

    const response = NextResponse.json({
      success: true,
      role: profile.role,
      destination,
      profile: {
        id: profile.id,
        fullName: profile.full_name,
        role: profile.role,
        agencyId: profile.agency_id,
        centerId: profile.center_id,
        mdcnNumber: profile.mdcn_number,
      },
    });

    // 4. Write the Supabase auth cookies onto the response actually returned.
    pendingCookies.forEach(({ name, value, options }) => response.cookies.set(name, value, options));

    return response;
  } catch (err) {
    console.error("Login route error:", err);
    return NextResponse.json({ success: false, error: "Internal server error" }, { status: 500 });
  }
}
