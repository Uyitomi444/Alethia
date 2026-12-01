import { NextResponse } from "next/server";
import { handle, watDay, progressOf, STATUS_LABEL } from "@/lib/api";
import { read } from "@/lib/data/store";
import { requireRole } from "@/lib/auth";
import { stationFor, activeAssessment, ONLINE_MS } from "@/lib/station";

/** Today's bookings, stations and live tests for the proctor's centre. */
export const GET = handle(async (req) => {
  const auth = await requireRole(req, "proctor");
  if ("error" in auth) return auth.error;
  const db = await read();
  const centerId = auth.user.centerId;
  const center = db.centers.find((c) => c.id === centerId);
  const today = watDay(new Date());
  const officer = (id: string) => db.officers.find((o) => o.id === id)!;
  const here = db.assessments.filter((a) => a.centerId === centerId);

  const todayList = here
    .filter((a) => watDay(a.scheduledFor) === today || a.status === "checked_in")
    .sort((a, b) => a.scheduledFor.localeCompare(b.scheduledFor))
    .map((a) => ({
      id: a.id,
      officerName: officer(a.officerId).fullName,
      serviceNumber: officer(a.officerId).serviceNumber,
      time: a.scheduledFor,
      status: a.status,
      statusLabel: STATUS_LABEL[a.status],
      pin: a.status === "checked_in" ? a.pin : null,
    }));

  const thisPc = await stationFor(req, db);
  const stations = db.workstations
    .filter((w) => w.centerId === centerId)
    .sort((a, b) => a.label.localeCompare(b.label))
    .map((w) => {
      const busy = activeAssessment(db, w.id);
      const online = !!w.lastSeenAt && Date.now() - new Date(w.lastSeenAt).getTime() < ONLINE_MS;
      const state = !w.registrationToken ? "Not set up" : busy ? "In use" : online ? "Free" : "Offline";
      return { id: w.id, label: w.label, state, isThisComputer: thisPc?.id === w.id };
    });

  const live = here
    .filter((a) => a.status === "in_progress" || (a.status === "checked_in" && a.workstationId))
    .map((a) => {
      const p = progressOf(db, a.id);
      const step =
        a.status === "checked_in"
          ? "Getting ready"
          : p.answered < p.totalQuestions
            ? `Question ${Math.min(p.answered + 1, p.totalQuestions)} of ${p.totalQuestions}`
            : `Voice ${Math.min(p.recorded + 1, p.totalPrompts)} of ${p.totalPrompts}`;
      return {
        id: a.id,
        officerName: officer(a.officerId).fullName,
        station: db.workstations.find((w) => w.id === a.workstationId)?.label ?? "—",
        step,
        percent: Math.round(((p.answered + p.recorded) / (p.totalQuestions + p.totalPrompts)) * 100),
      };
    });

  const alerts = here.filter((a) => a.alert).map((a) => ({ id: a.id, text: a.alert! }));
  return NextResponse.json({ center: center?.name ?? "", alerts, today: todayList, stations, live });
});
