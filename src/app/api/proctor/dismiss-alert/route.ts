import { NextResponse } from "next/server";
import { handle, jsonBody } from "@/lib/api";
import { mutate, audit } from "@/lib/data/store";
import { requireRole } from "@/lib/auth";

/** The proctor has seen an alert (e.g. "This isn't me"). */
export const POST = handle(async (req) => {
  const auth = await requireRole(req, "proctor");
  if ("error" in auth) return auth.error;
  const id = String((await jsonBody(req)).assessmentId ?? "");
  await mutate((db) => {
    const a = db.assessments.find((x) => x.id === id && x.centerId === auth.user.centerId);
    if (a?.alert) {
      a.alert = null;
      audit(db, auth.user.id, "alert.dismiss", a.id);
    }
  });
  return NextResponse.json({ ok: true });
});
