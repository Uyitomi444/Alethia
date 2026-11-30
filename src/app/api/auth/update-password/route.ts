import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { logAuditEvent } from "@/lib/audit";
import { clientIp } from "@/lib/rateLimit";

const MIN_PASSWORD_LENGTH = 12;

/** Set a new password for the user signed in via a recovery / invite link. */
export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      return NextResponse.json(
        { success: false, error: "Your link has expired. Please request a new password reset." },
        { status: 401 }
      );
    }

    const { password } = await request.json().catch(() => ({}));
    if (typeof password !== "string" || password.length < MIN_PASSWORD_LENGTH || password.length > 128) {
      return NextResponse.json(
        { success: false, error: `Password must be between ${MIN_PASSWORD_LENGTH} and 128 characters.` },
        { status: 400 }
      );
    }

    const { error } = await supabase.auth.updateUser({ password });
    if (error) {
      // Supabase rejects reused/weak passwords with a message that is safe to show.
      return NextResponse.json({ success: false, error: error.message }, { status: 400 });
    }

    // A successful reset lifts any login lockout for this account.
    if (user.email) {
      await createAdminClient().from("auth_rate_limits").delete().eq("email", user.email.toLowerCase());
    }
    await logAuditEvent({
      actorId: user.id,
      action: "AUTH_PASSWORD_SET",
      entity: "profiles",
      entityId: user.id,
      ip: clientIp(request),
    });

    // End the link-based session; the user signs in normally with the new password.
    await supabase.auth.signOut();
    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("Update password error:", err);
    return NextResponse.json({ success: false, error: "Internal server error" }, { status: 500 });
  }
}
