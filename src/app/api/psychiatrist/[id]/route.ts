import { NextResponse } from "next/server";
import { handle, bad, jsonBody } from "@/lib/api";
import { read, mutate, newId, nowIso, saveFile, audit } from "@/lib/data/store";
import { requireRole } from "@/lib/auth";
import { evaluateAssessment, formatDateTimeWAT } from "@/lib/assessment";
import { certificatePdf, newCertificateNumber } from "@/lib/documents";

type Ctx = { params: Promise<{ id: string }> };

/** At this many strong flags, signing Fit needs a note. */
const MANY_FLAGS = 5;

function highFlagCount(db: { questions: { id: number; text: string; domain: string }[]; answers: { assessmentId: string; questionId: number; answer: string }[] }, assessmentId: string) {
  const raw = db.questions.map((q) => ({
    question: q.text,
    domain: q.domain,
    answer: db.answers.find((x) => x.assessmentId === assessmentId && x.questionId === q.id)?.answer ?? "—",
  }));
  return evaluateAssessment(raw).highRiskCount;
}

/** One test: officer, score summary, answers (flagged first), voice recordings. */
export const GET = handle(async (req, { params }: Ctx) => {
  const auth = await requireRole(req, "psychiatrist");
  if ("error" in auth) return auth.error;
  const id = (await params).id;
  const db = await read();
  const a = db.assessments.find((x) => x.id === id);
  if (!a || (a.status !== "submitted" && a.status !== "reviewed")) return bad("Test not found.", 404);
  const o = db.officers.find((x) => x.id === a.officerId)!;

  const raw = db.questions.map((q) => ({
    question: q.text,
    domain: q.domain,
    answer: db.answers.find((x) => x.assessmentId === a.id && x.questionId === q.id)?.answer ?? "—",
  }));
  const ev = evaluateAssessment(raw);
  const answers = ev.scoredAnswers.map((s, i) => ({
    number: i + 1,
    topic: s.domain,
    question: s.question,
    answer: s.answer,
    flag: s.riskLevel === "high" ? "high" : s.riskLevel === "moderate" ? "some" : null,
  }));
  const det = db.determinations.find((d) => d.assessmentId === a.id);

  return NextResponse.json({
    id: a.id,
    status: a.status,
    officer: {
      name: o.fullName,
      serviceNumber: o.serviceNumber,
      rank: o.rank,
      agency: db.agencies.find((g) => g.id === o.agencyId)?.name ?? "",
      photoUrl: a.photoFile,
    },
    center: db.centers.find((c) => c.id === a.centerId)?.name ?? "",
    submittedAt: a.submittedAt,
    summary: {
      answered: raw.filter((r) => r.answer !== "—").length,
      total: raw.length,
      highFlags: ev.highRiskCount,
      someFlags: ev.moderateRiskCount,
      consistency: ev.consistencyPct,
    },
    answers,
    voice: db.voiceRecordings
      .filter((v) => v.assessmentId === a.id)
      .sort((x, y) => x.promptId - y.promptId)
      .map((v) => ({ prompt: v.prompt, url: v.fileUrl, durationSec: v.durationSec ?? null })),
    decision: det
      ? { result: det.result, notes: det.notes, signedAt: det.signedAt, signedBy: db.users.find((u) => u.id === det.psychiatristId)?.name }
      : null,
  });
});

/** Sign a decision. The psychiatrist always decides; nothing is automatic. */
export const POST = handle(async (req, { params }: Ctx) => {
  const auth = await requireRole(req, "psychiatrist");
  if ("error" in auth) return auth.error;
  const id = (await params).id;
  const b = await jsonBody(req);
  const result = String(b.result ?? "");
  const notes = String(b.notes ?? "").trim();
  if (!["fit", "unfit", "needs_review"].includes(result)) return bad("Pick Fit, Unfit or Needs more review.");
  if (result !== "fit" && notes.length < 5) return bad("Add a short note for this choice.");
  if (notes.length > 4000) return bad("The note is too long.");

  const out = await mutate((db) => {
    const a = db.assessments.find((x) => x.id === id);
    if (!a || a.status !== "submitted") return { error: "This test is not waiting for review." };
    if (result === "fit" && notes.length < 5 && highFlagCount(db, a.id) >= MANY_FLAGS) {
      return { error: "This officer has many red flags. Add a note to sign Fit." };
    }
    const signedAt = nowIso();
    const certificateNumber = result === "fit" ? newCertificateNumber(new Date().getFullYear()) : null;
    let pdf: Buffer | null = null;
    if (certificateNumber) {
      const o = db.officers.find((x) => x.id === a.officerId)!;
      const valid = new Date(signedAt);
      valid.setFullYear(valid.getFullYear() + 1);
      pdf = certificatePdf({
        certificateNumber, officerName: o.fullName, serviceNumber: o.serviceNumber, rank: o.rank,
        agency: db.agencies.find((g) => g.id === o.agencyId)?.name ?? "",
        center: db.centers.find((c) => c.id === a.centerId)?.name ?? "",
        psychiatrist: auth.user.name, license: auth.user.license,
        signedAt: formatDateTimeWAT(signedAt), validUntil: formatDateTimeWAT(valid),
      });
    }
    db.determinations.push({
      id: newId(), assessmentId: a.id, psychiatristId: auth.user.id,
      result: result as "fit" | "unfit" | "needs_review", notes, signedAt, certificateNumber,
    });
    a.status = "reviewed";
    audit(db, auth.user.id, "determination.sign", `${a.id} ${result}`);
    return { certificateNumber, pdf };
  });
  if ("error" in out) return bad(out.error!, 409);
  // Saved after the data update, which may retry if two people save at once.
  if (out.certificateNumber && out.pdf) await saveFile("certificates", `${out.certificateNumber}.pdf`, out.pdf);
  return NextResponse.json({ ok: true, certificateNumber: out.certificateNumber });
});
