import { NextResponse } from "next/server";
import { handle, jsonBody, bad } from "@/lib/api";
import { mutate, newId, nowIso, audit } from "@/lib/data/store";
import { requireRole } from "@/lib/auth";

/** Add an officer to this agency. */
export const POST = handle(async (req) => {
  const auth = await requireRole(req, "agency");
  if ("error" in auth) return auth.error;
  const b = await jsonBody(req);
  const fullName = String(b.fullName ?? "").trim();
  const serviceNumber = String(b.serviceNumber ?? "").trim().toUpperCase();
  const rank = String(b.rank ?? "").trim();
  if (fullName.length < 3) return bad("Enter the full name.");
  if (serviceNumber.length < 3) return bad("Enter the service number.");
  if (!rank) return bad("Enter the rank.");
  if (fullName.length > 100 || serviceNumber.length > 40 || rank.length > 40) return bad("That is too long.");

  const result = await mutate((db) => {
    if (db.officers.some((o) => o.serviceNumber === serviceNumber)) return null;
    const officer = { id: newId(), agencyId: auth.user.agencyId!, fullName, serviceNumber, rank, photoUrl: null, createdAt: nowIso() };
    db.officers.push(officer);
    audit(db, auth.user.id, "officer.add", serviceNumber);
    return officer;
  });
  if (!result) return bad("That service number already exists.", 409);
  return NextResponse.json({ officer: result });
});
