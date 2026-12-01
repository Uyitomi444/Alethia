import { NextResponse } from "next/server";
import { handle } from "@/lib/api";
import { read, mutate, nowIso } from "@/lib/data/store";
import { stationFor, unlockedTest } from "@/lib/station";

/** Is this computer a registered station, and is a test running on it? Fast: one file read. */
export const GET = handle(async (req) => {
  const db = await read();
  const ws = await stationFor(req, db);
  if (!ws) return NextResponse.json({ registered: false });

  // Heartbeat for the proctor's "Free / Offline" view (at most one write every 20 s).
  if (!ws.lastSeenAt || Date.now() - new Date(ws.lastSeenAt).getTime() > 20_000) {
    await mutate((d) => {
      const w = d.workstations.find((x) => x.id === ws.id);
      if (w) w.lastSeenAt = nowIso();
    });
  }

  const center = db.centers.find((c) => c.id === ws.centerId)?.name ?? "";
  const a = unlockedTest(req, db, ws.id);
  if (!a) return NextResponse.json({ registered: true, label: ws.label, center, test: null });

  const o = db.officers.find((x) => x.id === a.officerId)!;
  return NextResponse.json({
    registered: true,
    label: ws.label,
    center,
    test: {
      officer: { name: o.fullName, serviceNumber: o.serviceNumber, rank: o.rank },
      photoTaken: !!a.photoFile,
      started: a.status === "in_progress",
      answers: Object.fromEntries(db.answers.filter((x) => x.assessmentId === a.id).map((x) => [x.questionId, x.answer])),
      recorded: db.voiceRecordings.filter((v) => v.assessmentId === a.id).map((v) => v.promptId),
      photoNeeded: !a.photoFile,
      questions: db.questions.map(({ id, text }) => ({ id, text })),
      voicePrompts: db.voicePrompts,
    },
  });
});
