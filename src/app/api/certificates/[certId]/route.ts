import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { loadCertificate, normalizeCertNo } from "@/lib/certificates";

/**
 * Full certificate / referral document (includes duty limitations or referral reason).
 * Allowed: any active psychiatrist, or an active agency_admin of the officer's agency.
 */
export async function GET(_request: NextRequest, { params }: { params: Promise<{ certId: string }> }) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      return NextResponse.json({ success: false, error: "Authentication required" }, { status: 401 });
    }

    const { data: profile } = await createAdminClient()
      .from("profiles")
      .select("role, agency_id, active")
      .eq("id", user.id)
      .maybeSingle();
    const role = profile?.active ? profile.role : null;
    if (role !== "psychiatrist" && role !== "agency_admin") {
      return NextResponse.json({ success: false, error: "Forbidden" }, { status: 403 });
    }

    const certNo = normalizeCertNo((await params).certId);
    const record = certNo ? await loadCertificate(certNo) : null;

    // Agency admins get the same 403 for "other agency" and "does not exist", so they can't probe other agencies.
    if (role === "agency_admin" && (!record || !profile?.agency_id || record.agencyId !== profile.agency_id)) {
      return NextResponse.json({ success: false, error: "Forbidden" }, { status: 403 });
    }
    if (!record) {
      return NextResponse.json({ success: false, error: "Certificate record not found" }, { status: 404 });
    }

    return NextResponse.json(
      { success: true, certificate: record.full },
      { headers: { "Cache-Control": "private, no-store" } }
    );
  } catch (error) {
    console.error("Certificate document route error:", error);
    return NextResponse.json({ success: false, error: "Lookup error" }, { status: 500 });
  }
}
