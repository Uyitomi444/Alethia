import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { logAuditEvent } from "@/lib/audit";
import { getStationSession, getSessionProgress } from "@/lib/officerStation";

export async function POST(request: NextRequest) {
  try {
    const session = await getStationSession(request);
    if (!session) {
      return NextResponse.json({ success: false, error: "Invalid or expired session token" }, { status: 401 });
    }

    const progress = await getSessionProgress(session.id, session.consented_at);
    if (!progress.photo || !progress.voice) {
      return NextResponse.json(
        { success: false, error: "Identity photo and voice sample must be uploaded first." },
        { status: 409 }
      );
    }

    if (!session.consented_at) {
      const now = new Date().toISOString();
      const { error } = await createAdminClient()
        .from("assessment_sessions")
        .update({ consented_at: now, last_activity_at: now })
        .eq("id", session.id);
      if (error) {
        console.error("Consent update error:", error.message);
        return NextResponse.json({ success: false, error: "Failed to record consent" }, { status: 500 });
      }
      await logAuditEvent({
        actorId: null,
        action: "OFFICER_CONSENT_RECORDED",
        entity: "assessment_sessions",
        entityId: session.id,
      });
    }

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("Consent route error:", err);
    return NextResponse.json({ success: false, error: "Internal server error" }, { status: 500 });
  }
}
