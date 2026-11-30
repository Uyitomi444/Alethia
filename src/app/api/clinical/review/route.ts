import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { logAuditEvent } from "@/lib/audit";
import { formatDate } from "@/lib/assessment";
import type { DeterminationOutcome } from "@/lib/supabase/types";

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    const admin = createAdminClient();

    // Verify user is a psychiatrist
    const { data: profile } = await admin
      .from("profiles")
      .select("role, full_name, mdcn_number")
      .eq("id", user.id)
      .single();

    if (!profile || profile.role !== "psychiatrist") {
      return NextResponse.json({ success: false, error: "Forbidden: Psychiatrist role required" }, { status: 403 });
    }

    const body = await request.json();
    const { sessionId, determination, clinicalNotes, limitations } = body;

    if (!sessionId || !determination) {
      return NextResponse.json({ success: false, error: "Session ID and determination are required" }, { status: 400 });
    }

    if (!clinicalNotes || !clinicalNotes.trim()) {
      return NextResponse.json({ success: false, error: "Clinical evaluation notes are required" }, { status: 400 });
    }

    const cleanLimitations =
      typeof limitations === "string" && limitations.trim() ? limitations.trim().slice(0, 500) : null;
    if (determination.toLowerCase() !== "fit" && !cleanLimitations) {
      return NextResponse.json(
        { success: false, error: "A referral reason is required (it is shown on the referral document)" },
        { status: 400 }
      );
    }

    const outcome: DeterminationOutcome = determination.toLowerCase() === "fit" ? "fit" : "referred";

    // 1. Fetch Session & Officer
    const { data: session, error: sessionErr } = await admin
      .from("assessment_sessions")
      .select("*, officers(*)")
      .eq("id", sessionId)
      .single();

    if (sessionErr || !session) {
      return NextResponse.json({ success: false, error: "Assessment session not found" }, { status: 404 });
    }

    if (session.status !== "awaiting_review") {
      return NextResponse.json(
        { success: false, error: "This session is not awaiting review (it may already be determined)." },
        { status: 409 }
      );
    }

    const officer = session.officers as any;
    // One certificate number per determination: ALT-<year>-<badge>-<short id>[-REF]
    const determinationId = crypto.randomUUID();
    const cleanBadge = (officer?.service_no || "OFF").replace(/[^a-zA-Z0-9]/g, "-").toUpperCase();
    const shortId = determinationId.replace(/-/g, "").slice(0, 8).toUpperCase();
    const certificateNo = `ALT-${new Date().getFullYear()}-${cleanBadge}-${shortId}${outcome === "fit" ? "" : "-REF"}`;

    const now = new Date();
    const due = new Date();
    if (outcome === "fit") {
      due.setFullYear(now.getFullYear() + 1);
    } else {
      due.setDate(now.getDate() + 90);
    }

    // 2. Insert into determinations table
    const { data: detRecord, error: detErr } = await admin
      .from("determinations")
      .insert({
        id: determinationId,
        session_id: sessionId,
        officer_id: session.officer_id,
        psychiatrist_id: user.id,
        outcome,
        notes: clinicalNotes.trim(),
        // Printed on the certificate exactly as the psychiatrist wrote it; never a system default.
        limitations: cleanLimitations,
        issued_at: now.toISOString(),
        due_at: due.toISOString(),
        certificate_no: certificateNo,
      })
      .select()
      .single();

    if (detErr) {
      console.error("Determination insert error:", detErr.message);
      return NextResponse.json({ success: false, error: "Failed to save determination" }, { status: 500 });
    }

    // 3. Update Officer status
    const targetStatus = outcome === "fit" ? "certified_fit" : "referred";
    await admin
      .from("officers")
      .update({
        status: targetStatus,
        updated_at: now.toISOString(),
      })
      .eq("id", session.officer_id);

    // 4. Update Session status to determined
    await admin
      .from("assessment_sessions")
      .update({
        status: "determined",
        last_activity_at: now.toISOString(),
      })
      .eq("id", sessionId);

    // 5. Immutable Audit Log
    await logAuditEvent({
      actorId: user.id,
      action: "CLINICAL_DETERMINATION_SIGNED",
      entity: "determinations",
      entityId: detRecord.id,
      metadata: {
        officerId: session.officer_id,
        sessionId,
        outcome,
        certificateNo,
        clinician: profile.full_name,
        mdcn: profile.mdcn_number,
      },
      ip: request.headers.get("x-forwarded-for")?.split(",")[0] || null,
    });

    return NextResponse.json({
      success: true,
      determinationId: detRecord.id,
      certificateNo,
      outcome,
      issuedAt: formatDate(now),
      dueAt: formatDate(due),
    });
  } catch (err: any) {
    console.error("Clinical review POST error:", err);
    return NextResponse.json({ success: false, error: "Internal server error" }, { status: 500 });
  }
}
