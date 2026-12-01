import { NextResponse } from "next/server";
import { handle, jsonBody, bad } from "@/lib/api";
import { mutate, newId, audit } from "@/lib/data/store";
import { requireRole } from "@/lib/auth";

/** Schedule a test: officer + center + date/time (ISO). */
export const POST = handle(async (req) => {
  const auth = await requireRole(req, "agency");
  if ("error" in auth) return auth.error;
  const b = await jsonBody(req);
  const officerId = String(b.officerId ?? "");
  const centerId = String(b.centerId ?? "");
  const when = new Date(String(b.scheduledFor ?? ""));
  if (isNaN(when.getTime())) return bad("Pick a date and time.");
  if (when.getTime() < Date.now() - 12 * 3600_000) return bad("Pick a date that is not in the past.");

  const out = await mutate((db) => {
    const officer = db.officers.find((o) => o.id === officerId && o.agencyId === auth.user.agencyId);
    if (!officer) return "Pick an officer.";
    if (!db.centers.some((c) => c.id === centerId)) return "Pick a centre.";
    const open = db.assessments.find(
      (a) => a.officerId === officerId && ["scheduled", "checked_in", "in_progress"].includes(a.status)
    );
    if (open) return "This officer already has a test booked.";
    db.assessments.push({
      id: newId(), officerId, centerId, workstationId: null, scheduledFor: when.toISOString(), status: "scheduled",
      pin: null, checkedInAt: null, consentedAt: null, startedAt: null, submittedAt: null, photoFile: null,
    });
    audit(db, auth.user.id, "assessment.schedule", officer.serviceNumber);
    return null;
  });
  if (out) return bad(out);
  return NextResponse.json({ ok: true });
});
