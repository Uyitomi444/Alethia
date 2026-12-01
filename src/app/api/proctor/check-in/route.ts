import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { handle, jsonBody, bad } from "@/lib/api";
import { mutate, nowIso, audit } from "@/lib/data/store";
import { requireRole } from "@/lib/auth";

/** Check an officer in and give them a 6-digit PIN. */
export const POST = handle(async (req) => {
  const auth = await requireRole(req, "proctor");
  if ("error" in auth) return auth.error;
  const id = String((await jsonBody(req)).assessmentId ?? "");

  const out = await mutate((db) => {
    const a = db.assessments.find((x) => x.id === id && x.centerId === auth.user.centerId);
    if (!a) return { error: "Booking not found." };
    if (a.status === "checked_in") return { pin: a.pin };
    if (a.status !== "scheduled") return { error: "This officer has already started." };
    const used = new Set(db.assessments.filter((x) => x.status === "checked_in" || x.status === "in_progress").map((x) => x.pin));
    let pin = "";
    do pin = String(crypto.randomInt(100000, 1000000)); while (used.has(pin));
    a.status = "checked_in";
    a.pin = pin;
    a.checkedInAt = nowIso();
    audit(db, auth.user.id, "assessment.check_in", a.id);
    return { pin };
  });
  if ("error" in out) return bad(out.error!);
  return NextResponse.json({ pin: out.pin });
});
