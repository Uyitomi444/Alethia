import crypto from "node:crypto";
import type { NextRequest } from "next/server";
import { read, type Db } from "@/lib/data/store";

export const STATION_COOKIE = "alethia_station";
export const stationCookie = {
  httpOnly: true,
  sameSite: "strict" as const,
  secure: process.env.NODE_ENV === "production",
  path: "/",
  maxAge: 180 * 24 * 3600,
};

export const sha256 = (v: string) => crypto.createHash("sha256").update(v).digest("hex");
export const newStationToken = () => crypto.randomBytes(32).toString("hex");

/** A station counts as online if it checked in during the last minute. */
export const ONLINE_MS = 60_000;

/** The workstation this browser is registered as, or null. */
export async function stationFor(req: NextRequest, db?: Readonly<Db>) {
  db ??= await read();
  const token = req.cookies.get(STATION_COOKIE)?.value;
  if (!token) return null;
  const hash = sha256(token);
  return db.workstations.find((w) => w.registrationToken === hash) ?? null;
}

/** Header the station page sends with the token it got from a correct PIN (kept in memory only). */
export const UNLOCK_HEADER = "x-station-unlock";

/** The active test on this station, but only if this page entered its PIN. */
export function unlockedTest(req: NextRequest, db: Readonly<Db>, workstationId: string) {
  const a = activeAssessment(db, workstationId);
  const token = req.headers.get(UNLOCK_HEADER);
  return a && token && a.unlockHash === sha256(token) ? a : null;
}

/** The test currently running on this workstation (checked in or in progress). */
export function activeAssessment(db: Readonly<Db>, workstationId: string) {
  return (
    db.assessments.find(
      (a) => a.workstationId === workstationId && (a.status === "checked_in" || a.status === "in_progress")
    ) ?? null
  );
}
