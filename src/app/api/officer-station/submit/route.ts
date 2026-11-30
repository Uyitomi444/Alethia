import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { logAuditEvent } from "@/lib/audit";
import { getSessionProgress, getStationSession, QUESTION_IDS, VALID_ANSWERS } from "@/lib/officerStation";

export async function POST(request: NextRequest) {
  try {
    const session = await getStationSession(request);
    if (!session) {
      return NextResponse.json({ success: false, error: "Invalid or expired session token" }, { status: 401 });
    }

    const body = await request.json().catch(() => ({}));
    const answers: { questionId: number; answer: string }[] = Array.isArray(body.answers) ? body.answers : [];
    const valid = answers.filter((a) => QUESTION_IDS.has(Number(a.questionId)) && VALID_ANSWERS.has(a.answer));
    if (valid.length !== answers.length) {
      return NextResponse.json({ success: false, error: "Invalid answer payload" }, { status: 400 });
    }

    const admin = createAdminClient();
    if (valid.length) {
      const { error: upsertErr } = await admin.from("responses").upsert(
        valid.map((a) => ({ session_id: session.id, question_id: Number(a.questionId), answer: a.answer })),
        { onConflict: "session_id,question_id" }
      );
      if (upsertErr) {
        console.error("Responses upsert error:", upsertErr.message);
        return NextResponse.json({ success: false, error: "Failed to save answers" }, { status: 500 });
      }
    }

    // All prerequisites must be on the server before the session can be submitted.
    const progress = await getSessionProgress(session.id, session.consented_at);
    const missing: string[] = [];
    if (!progress.photo) missing.push("identity photo");
    if (!progress.voice) missing.push("voice sample");
    if (!progress.consent) missing.push("consent");
    const answered = Object.keys(progress.answers).length;
    if (answered < QUESTION_IDS.size) missing.push(`${QUESTION_IDS.size - answered} answer(s)`);
    if (missing.length) {
      return NextResponse.json({ success: false, error: `Cannot submit yet — missing ${missing.join(", ")}` }, { status: 409 });
    }

    const now = new Date().toISOString();
    const { error: sessErr } = await admin
      .from("assessment_sessions")
      .update({ status: "awaiting_review", submitted_at: now, last_activity_at: now, station_token_hash: null })
      .eq("id", session.id)
      .eq("status", "in_progress");
    if (sessErr) {
      console.error("Session submit update error:", sessErr.message);
      return NextResponse.json({ success: false, error: "Failed to submit assessment" }, { status: 500 });
    }

    await admin.from("officers").update({ status: "awaiting_review", updated_at: now }).eq("id", session.officer_id);
    if (session.workstation_id) {
      await admin.from("workstations").update({ status: "idle", updated_at: now }).eq("id", session.workstation_id);
    }

    await logAuditEvent({
      actorId: null,
      action: "OFFICER_ASSESSMENT_SUBMITTED",
      entity: "assessment_sessions",
      entityId: session.id,
      metadata: { officerId: session.officer_id, proctorId: session.proctor_id, answersCount: answered },
    });

    const response = NextResponse.json({ success: true, submittedAt: now });
    response.cookies.delete("station_token");
    return response;
  } catch (err) {
    console.error("Session submit error:", err);
    return NextResponse.json({ success: false, error: "Internal server error" }, { status: 500 });
  }
}
