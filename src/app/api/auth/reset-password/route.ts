import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { logAuditEvent } from "@/lib/audit";
import { allowRequest, clientIp } from "@/lib/rateLimit";
import { siteUrl } from "@/lib/siteUrl";

const GENERIC_OK = {
  success: true,
  message: "If an account exists for this email, password reset instructions have been sent.",
};

export async function POST(request: NextRequest) {
  try {
    const ip = clientIp(request);

    // Per-IP limit: 5 requests / hour.
    if (!(await allowRequest("forgot_password:ip", ip, 5, 3600))) {
      return NextResponse.json(
        { success: false, error: "Too many requests. Please try again later." },
        { status: 429 }
      );
    }

    const { email } = await request.json().catch(() => ({}));
    if (typeof email !== "string" || !email.includes("@") || email.length > 254) {
      return NextResponse.json({ success: false, error: "A valid email address is required" }, { status: 400 });
    }
    const normalizedEmail = email.toLowerCase().trim();

    // Per-email limit: 3 / hour. Over the limit we silently skip sending (same response, no enumeration).
    const emailKey = crypto.createHash("sha256").update(normalizedEmail).digest("hex");
    if (await allowRequest("forgot_password:email", emailKey, 3, 3600)) {
      const { error } = await createAdminClient().auth.resetPasswordForEmail(normalizedEmail, {
        redirectTo: `${siteUrl(request)}/auth/set-password`,
      });
      if (error) console.warn("Reset password note:", error.message);
    }

    await logAuditEvent({
      actorId: null,
      action: "AUTH_PASSWORD_RESET_REQUESTED",
      entity: "profiles",
      entityId: emailKey.slice(0, 16), // never store the raw email in the audit log for unknown accounts
      ip,
    });

    return NextResponse.json(GENERIC_OK);
  } catch (err) {
    console.error("Reset password route error:", err);
    return NextResponse.json({ success: false, error: "Internal server error" }, { status: 500 });
  }
}
