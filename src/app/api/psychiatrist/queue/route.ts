import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { evaluateAssessment, ASSESSMENT_QUESTIONS } from "@/lib/assessment";
import type { PriorityTier } from "@/lib/assessment";

const TIER_WEIGHT: Record<PriorityTier, number> = {
  URGENT: 3,
  ELEVATED: 2,
  ROUTINE: 1,
};

export async function GET(request: NextRequest) {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    const admin = createAdminClient();

    // Verify psychiatrist role
    const { data: profile } = await admin
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .single();

    if (!profile || profile.role !== "psychiatrist") {
      return NextResponse.json({ success: false, error: "Forbidden: Psychiatrist access required" }, { status: 403 });
    }

    // Query submitted sessions awaiting review
    const { data: sessions, error } = await admin
      .from("assessment_sessions")
      .select(`
        id,
        status,
        submitted_at,
        created_at,
        officers (
          id,
          full_name,
          rank,
          service_no,
          unit,
          status,
          agencies (name)
        ),
        responses (
          question_id,
          answer
        ),
        media (
          kind,
          storage_path
        )
      `)
      .eq("status", "awaiting_review")
      .order("submitted_at", { ascending: false });

    if (error) {
      console.error("Psychiatrist queue fetch error:", error.message);
      return NextResponse.json({ success: false, error: "Failed to fetch queue" }, { status: 500 });
    }

    const formattedQueue = (sessions || []).map((s: any) => {
      const off = s.officers;
      const responses = s.responses || [];

      // Format answers for evaluation
      const mappedAnswers = responses.map((r: any) => {
        const qMeta = ASSESSMENT_QUESTIONS.find((q) => q.id === r.question_id);
        return {
          question: qMeta?.text || `Question ${r.question_id}`,
          answer: r.answer,
          domain: qMeta?.domain || "Duty Readiness",
        };
      });

      const evaluation = evaluateAssessment(mappedAnswers);

      const hasVoice = (s.media || []).some((m: any) => m.kind === "voice");
      const hasPhoto = (s.media || []).some((m: any) => m.kind === "photo");

      return {
        id: s.id,
        sessionId: s.id,
        officerId: off?.id,
        name: off?.full_name,
        rank: off?.rank,
        badge: off?.service_no,
        unit: off?.unit,
        agency: off?.agencies?.name ?? null,
        status: off?.status,
        tier: evaluation.tier,
        flagSummary: evaluation.flagSummary,
        flags: evaluation.flags,
        consistencyPct: evaluation.consistencyPct,
        answers: evaluation.scoredAnswers,
        completedAt: s.submitted_at || s.created_at,
        submittedAt: new Date(s.submitted_at || s.created_at).getTime(),
        hasVoice,
        hasPhoto,
      };
    });

    // Sort by priority (Urgent → Elevated → Routine) and then by submission time (most recent first)
    formattedQueue.sort((a, b) => {
      const weightA = TIER_WEIGHT[a.tier as PriorityTier] || 1;
      const weightB = TIER_WEIGHT[b.tier as PriorityTier] || 1;
      if (weightB !== weightA) {
        return weightB - weightA;
      }
      return b.submittedAt - a.submittedAt;
    });

    return NextResponse.json({ success: true, queue: formattedQueue });
  } catch (err: any) {
    console.error("Queue route error:", err);
    return NextResponse.json({ success: false, error: "Internal server error" }, { status: 500 });
  }
}
