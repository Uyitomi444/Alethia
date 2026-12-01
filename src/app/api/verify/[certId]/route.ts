import { NextResponse } from "next/server";
import { handle, bad } from "@/lib/api";
import { read } from "@/lib/data/store";
import { formatDate } from "@/lib/assessment";

/** Public certificate check. Shows only status, name, agency and dates. */
export const GET = handle(async (_req, { params }: { params: Promise<{ certId: string }> }) => {
  const no = decodeURIComponent((await params).certId).trim().toUpperCase();
  const db = await read();
  const det = db.determinations.find((d) => d.certificateNumber === no);
  if (!det) return bad("No certificate with that number.", 404);
  const a = db.assessments.find((x) => x.id === det.assessmentId)!;
  const o = db.officers.find((x) => x.id === a.officerId)!;
  const validUntil = new Date(det.signedAt);
  validUntil.setFullYear(validUntil.getFullYear() + 1);
  const newer = db.determinations
    .filter((d) => d.signedAt > det.signedAt)
    .some((d) => db.assessments.find((x) => x.id === d.assessmentId)?.officerId === o.id);
  const status = newer ? "Replaced by a newer result" : validUntil.getTime() < Date.now() ? "Expired" : "Valid";
  return NextResponse.json({
    certificateNumber: no,
    status,
    officerName: o.fullName,
    agency: db.agencies.find((g) => g.id === o.agencyId)?.name ?? null,
    signedOn: formatDate(det.signedAt),
    validUntil: formatDate(validUntil),
  });
});
