import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  getStationSession,
  QUESTION_IDS,
  STATION_TOKEN_COOKIE,
  stationCookieOptions,
  VALID_ANSWERS,
} from "@/lib/officerStation";

/** Save a single answer as the officer goes, so a reload can resume the questionnaire. */
export async function POST(request: NextRequest) {
  try {
    const session = await getStationSession(request);
    if (!session) {
      return NextResponse.json({ success: false, error: "Invalid or expired session token" }, { status: 401 });
    }
    if (!session.consented_at) {
      return NextResponse.json({ success: false, error: "Consent has not been recorded" }, { status: 409 });
    }

    const { questionId, answer } = await request.json().catch(() => ({}));
    if (!QUESTION_IDS.has(Number(questionId)) || !VALID_ANSWERS.has(answer)) {
      return NextResponse.json({ success: false, error: "Invalid questionId or answer" }, { status: 400 });
    }

    const admin = createAdminClient();
    const { error } = await admin
      .from("responses")
      .upsert(
        { session_id: session.id, question_id: Number(questionId), answer },
        { onConflict: "session_id,question_id" }
      );
    if (error) {
      console.error("Response upsert error:", error.message);
      return NextResponse.json({ success: false, error: "Failed to save response" }, { status: 500 });
    }
    await admin.from("assessment_sessions").update({ last_activity_at: new Date().toISOString() }).eq("id", session.id);

    // Sliding 90-minute token lifetime while the officer is active.
    const response = NextResponse.json({ success: true });
    response.cookies.set(STATION_TOKEN_COOKIE, session.token, stationCookieOptions);
    return response;
  } catch (err) {
    console.error("Save response error:", err);
    return NextResponse.json({ success: false, error: "Internal server error" }, { status: 500 });
  }
}
