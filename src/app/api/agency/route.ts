import { NextResponse } from "next/server";
import { handle, resultLabel, STATUS_LABEL } from "@/lib/api";
import { read } from "@/lib/data/store";
import { requireRole } from "@/lib/auth";

/** Everything the agency portal shows: officers, centers, results. */
export const GET = handle(async (req) => {
  const auth = await requireRole(req, "agency");
  if ("error" in auth) return auth.error;
  const db = await read();
  const agencyId = auth.user.agencyId;
  const officers = db.officers
    .filter((o) => o.agencyId === agencyId)
    .sort((a, b) => a.fullName.localeCompare(b.fullName));
  const ids = new Set(officers.map((o) => o.id));
  const results = db.assessments
    .filter((a) => ids.has(a.officerId))
    .sort((a, b) => b.scheduledFor.localeCompare(a.scheduledFor))
    .map((a) => {
      const o = officers.find((x) => x.id === a.officerId)!;
      const det = db.determinations.find((d) => d.assessmentId === a.id);
      return {
        id: a.id,
        officerName: o.fullName,
        serviceNumber: o.serviceNumber,
        date: a.scheduledFor,
        center: db.centers.find((c) => c.id === a.centerId)?.name ?? "—",
        status: STATUS_LABEL[a.status],
        result: resultLabel(db, a),
        certificateUrl: det?.certificateNumber ? `/api/files/certificates/${det.certificateNumber}.pdf` : null,
      };
    });
  return NextResponse.json({
    agency: db.agencies.find((a) => a.id === agencyId)?.name ?? "",
    officers: officers.map(({ id, fullName, serviceNumber, rank }) => ({ id, fullName, serviceNumber, rank })),
    centers: db.centers.map(({ id, name }) => ({ id, name })),
    results,
  });
});
