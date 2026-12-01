import { NextResponse } from "next/server";
import { handle, jsonBody, bad } from "@/lib/api";
import { mutate, nowIso, audit } from "@/lib/data/store";
import { requireRole } from "@/lib/auth";
import { STATION_COOKIE, stationCookie, newStationToken, sha256 } from "@/lib/station";

/** Register THIS browser as one of the centre's workstations. */
export const POST = handle(async (req) => {
  const auth = await requireRole(req, "proctor");
  if ("error" in auth) return auth.error;
  const workstationId = String((await jsonBody(req)).workstationId ?? "");
  const token = newStationToken();

  const label = await mutate((db) => {
    const w = db.workstations.find((x) => x.id === workstationId && x.centerId === auth.user.centerId);
    if (!w) return null;
    w.registrationToken = sha256(token);
    // A newly registered station starts Free. Unfinished tests on it can resume with their PIN on any station.
    for (const a of db.assessments) {
      if (a.workstationId === w.id && (a.status === "checked_in" || a.status === "in_progress")) {
        a.workstationId = null;
        a.unlockHash = null;
      }
    }
    w.lastSeenAt = nowIso();
    audit(db, auth.user.id, "station.register", w.label);
    return w.label;
  });
  if (!label) return bad("Pick a station.");
  const res = NextResponse.json({ label });
  res.cookies.set(STATION_COOKIE, token, stationCookie);
  return res;
});
