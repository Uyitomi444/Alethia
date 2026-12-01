import { NextResponse } from "next/server";
import { handle, resultLabel } from "@/lib/api";
import { read } from "@/lib/data/store";
import { requireRole } from "@/lib/auth";

/** Tests waiting for review, and past decisions. */
export const GET = handle(async (req) => {
  const auth = await requireRole(req, "psychiatrist");
  if ("error" in auth) return auth.error;
  const db = await read();
  const row = (id: string) => {
    const a = db.assessments.find((x) => x.id === id)!;
    const o = db.officers.find((x) => x.id === a.officerId)!;
    return {
      id: a.id,
      officerName: o.fullName,
      serviceNumber: o.serviceNumber,
      agency: db.agencies.find((g) => g.id === o.agencyId)?.name ?? "",
      submittedAt: a.submittedAt,
    };
  };
  const toReview = db.assessments
    .filter((a) => a.status === "submitted")
    .sort((a, b) => (a.submittedAt ?? "").localeCompare(b.submittedAt ?? ""))
    .map((a) => row(a.id));
  const done = db.determinations
    .slice()
    .sort((a, b) => b.signedAt.localeCompare(a.signedAt))
    .map((d) => ({
      ...row(d.assessmentId),
      result: resultLabel(db, db.assessments.find((x) => x.id === d.assessmentId)!),
      signedAt: d.signedAt,
      signedBy: db.users.find((u) => u.id === d.psychiatristId)?.name ?? "",
      certificateUrl: d.certificateNumber ? `/api/files/certificates/${d.certificateNumber}.pdf` : null,
    }));
  return NextResponse.json({ toReview, done });
});
