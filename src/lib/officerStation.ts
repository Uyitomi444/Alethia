import type { NextRequest } from "next/server";
import crypto from "crypto";
import { createAdminClient } from "@/lib/supabase/admin";
import { ASSESSMENT_QUESTIONS } from "@/lib/assessment";

export const STATION_TOKEN_COOKIE = "station_token";

export const stationCookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "strict" as const,
  maxAge: 90 * 60,
  path: "/",
};

export function sha256(value: string) {
  return crypto.createHash("sha256").update(value).digest("hex");
}

/** Resolve the in-progress assessment session bound to this browser's station token. */
export async function getStationSession(request: NextRequest) {
  const token = request.cookies.get(STATION_TOKEN_COOKIE)?.value;
  if (!token) return null;
  const admin = createAdminClient();
  const { data } = await admin
    .from("assessment_sessions")
    .select("id, status, officer_id, workstation_id, proctor_id, consented_at")
    .eq("station_token_hash", sha256(token))
    .eq("status", "in_progress")
    .maybeSingle();
  return data ? { ...data, token } : null;
}

export interface StationProgress {
  photo: boolean;
  voice: boolean;
  consent: boolean;
  /** question_id -> answer */
  answers: Record<number, string>;
}

export async function getSessionProgress(sessionId: string, consentedAt: string | null): Promise<StationProgress> {
  const admin = createAdminClient();
  const [{ data: media }, { data: responses }] = await Promise.all([
    admin.from("media").select("kind").eq("session_id", sessionId),
    admin.from("responses").select("question_id, answer").eq("session_id", sessionId),
  ]);
  const kinds = new Set((media || []).map((m) => m.kind));
  const answers: Record<number, string> = {};
  for (const r of responses || []) answers[r.question_id] = r.answer;
  return { photo: kinds.has("photo"), voice: kinds.has("voice"), consent: Boolean(consentedAt), answers };
}

/** Step the officer should resume at: 2 identity, 3 consent, 4 questionnaire. */
export function resumeStepFor(p: StationProgress): 2 | 3 | 4 {
  if (!p.photo || !p.voice) return 2;
  if (!p.consent) return 3;
  return 4;
}

export const VALID_ANSWERS = new Set(["Yes", "Sometimes", "No"]);
export const QUESTION_IDS = new Set(ASSESSMENT_QUESTIONS.map((q) => q.id));
