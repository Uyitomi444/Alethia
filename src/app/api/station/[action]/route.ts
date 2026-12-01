import { NextResponse, type NextRequest } from "next/server";
import { handle, bad, jsonBody } from "@/lib/api";
import { read, mutate, nowIso, newId, saveFile, audit, type Db, type Assessment } from "@/lib/data/store";
import crypto from "node:crypto";
import { stationFor, unlockedTest, sha256, newStationToken } from "@/lib/station";

const ANSWERS = new Set(["Yes", "Sometimes", "No"]);
const MAX_PHOTO = 5 * 1024 * 1024;
const MAX_VOICE = 10 * 1024 * 1024;
const pinTries = new Map<string, { count: number; since: number }>();
// Staff exit box: 5 wrong tries locks it for 1 minute (per station).
const exitFails = new Map<string, { count: number; until: number }>();

/** The one code that unlocks "Staff exit" on officer stations. */
const STAFF_EXIT_CODE = "000000";

/** Check the staff exit code. Does NOT sign anyone in. */
async function staffCheck(req: NextRequest, stationId: string) {
  const f = exitFails.get(stationId);
  if (f && f.until > Date.now()) return { error: bad("Too many tries. Wait 1 minute.", 429) };
  const code = String((await jsonBody(req)).code ?? "").trim();
  if (!/^\d{6}$/.test(code)) return { error: bad("The code has 6 numbers.") };
  if (!crypto.timingSafeEqual(Buffer.from(code), Buffer.from(STAFF_EXIT_CODE))) {
    const n = (f && !f.until ? f.count : 0) + 1;
    exitFails.set(stationId, n >= 5 ? { count: 0, until: Date.now() + 60_000 } : { count: n, until: 0 });
    return { error: bad(n >= 5 ? "Too many tries. Wait 1 minute." : "Wrong code.", n >= 5 ? 429 : 401) };
  }
  exitFails.delete(stationId);
  return {};
}

type Ctx = { params: Promise<{ action: string }> };

/** Run fn on this station's active test inside one save. */
async function withTest(req: NextRequest, fn: (db: Db, a: Assessment) => string | null) {
  const ws = await stationFor(req);
  if (!ws) return bad("This computer is not set up. Ask the proctor.", 403);
  const err = await mutate((db) => {
    const a = db.assessments.find((x) => x.id === unlockedTest(req, db, ws.id)?.id);
    if (!a) return "Enter your PIN again.";
    return fn(db, a);
  });
  return err ? bad(err, 409) : NextResponse.json({ ok: true });
}

async function fileFrom(req: NextRequest, field: string, type: string, max: number) {
  const form = await req.formData().catch(() => null);
  const f = form?.get(field);
  if (!(f instanceof File) || f.size === 0) return { error: "No file received. Try again." };
  if (!f.type.startsWith(type)) return { error: "Wrong file type." };
  if (f.size > max) return { error: "File is too big." };
  return { form: form!, bytes: Buffer.from(await f.arrayBuffer()) };
}

export const POST = handle(async (req, { params }: Ctx) => {
  const action = (await params).action;
  const ws = await stationFor(req);
  // Staff exit works even on a computer that is not set up yet.
  if (action === "staff-check" || action === "staff-exit") {
    const key = ws?.id ?? "unregistered";
    const label = ws?.label ?? "an unregistered computer";
    switch (action) {
      case "staff-check": {
        const r = await staffCheck(req, key);
        return r.error ?? NextResponse.json({ ok: true });
      }

      case "staff-exit": {
        // Re-check the code, then free the station. Answers are already saved,
        // so the officer can carry on later (on any station) with the same PIN.
        const r = await staffCheck(req, key);
        if (r.error) return r.error;
        await mutate((db) => {
          const open = ws && db.assessments.find(
            (x) => x.workstationId === ws.id && (x.status === "checked_in" || x.status === "in_progress")
          );
          if (open) {
            open.unlockHash = null;
            open.workstationId = null;
          }
          audit(db, null, "station.staff_exit", `Staff exit on ${label}${open ? `, paused test ${open.id}` : ""}`);
        });
        return NextResponse.json({ ok: true });
      }

    }
  }
  if (!ws) return bad("This computer is not set up. Ask the proctor.", 403);

  switch (action) {
    case "pin": {
      const t = pinTries.get(ws.id);
      if (t && Date.now() - t.since < 15 * 60_000 && t.count >= 10) return bad("Too many tries. Ask the proctor.", 429);
      const pin = String((await jsonBody(req)).pin ?? "").trim();
      if (!/^\d{6}$/.test(pin)) return bad("The PIN has 6 numbers.");
      const token = newStationToken();
      const err = await mutate((db) => {
        // A new test, or resuming an unfinished one on this same station. Always needs the PIN.
        const a = db.assessments.find(
          (x) =>
            x.pin === pin &&
            (x.status === "checked_in" || x.status === "in_progress") &&
            x.centerId === ws.centerId &&
            (!x.workstationId || x.workstationId === ws.id)
        );
        if (!a) return "Wrong PIN. Check with the proctor.";
        const other = db.assessments.find(
          (x) => x.id !== a.id && x.workstationId === ws.id && (x.status === "checked_in" || x.status === "in_progress")
        );
        if (other) return "Another test is on this station. Ask the proctor.";
        a.workstationId = ws.id;
        a.unlockHash = sha256(token);
        audit(db, null, "station.pin_ok", `${ws.label} ${a.id}`);
        return null;
      });
      if (err) {
        const cur = t && Date.now() - t.since < 15 * 60_000 ? t : { count: 0, since: Date.now() };
        pinTries.set(ws.id, { ...cur, count: cur.count + 1 });
        return bad(err);
      }
      pinTries.delete(ws.id);
      return NextResponse.json({ token });
    }

    case "not-me":
      return withTest(req, (db, a) => {
        if (a.status !== "checked_in") return "The test has started.";
        const o = db.officers.find((x) => x.id === a.officerId);
        a.workstationId = null;
        a.photoFile = null;
        a.unlockHash = null;
        a.alert = `At ${ws.label}: the person said "This isn't me" for ${o?.fullName ?? "an officer"}.`;
        audit(db, null, "station.not_me", `${ws.label} ${a.id}`);
        return null;
      });

    case "photo": {
      const f = await fileFrom(req, "photo", "image/jpeg", MAX_PHOTO);
      if ("error" in f) return bad(f.error!);
      const a = unlockedTest(req, await read(), ws.id);
      if (!a) return bad("Enter your PIN again.", 409);
      const url = await saveFile("photos", `${a.id}.jpg`, f.bytes);
      return withTest(req, (_db, x) => {
        x.photoFile = url;
        return null;
      });
    }

    case "start":
      return withTest(req, (db, a) => {
        if (!a.photoFile) return "Take your photo first.";
        if (a.status === "checked_in") {
          a.status = "in_progress";
          a.consentedAt = a.startedAt = nowIso();
          audit(db, null, "assessment.start", a.id);
        }
        return null;
      });

    case "answer": {
      const b = await jsonBody(req);
      const questionId = Number(b.questionId);
      const answer = String(b.answer ?? "");
      if (!ANSWERS.has(answer)) return bad("Pick an answer.");
      return withTest(req, (db, a) => {
        if (a.status !== "in_progress") return "Agree to start first.";
        if (!db.questions.some((q) => q.id === questionId)) return "Unknown question.";
        const existing = db.answers.find((x) => x.assessmentId === a.id && x.questionId === questionId);
        if (existing) existing.answer = answer;
        else db.answers.push({ id: newId(), assessmentId: a.id, questionId, answer, createdAt: nowIso() });
        return null;
      });
    }

    case "voice": {
      const f = await fileFrom(req, "audio", "audio/webm", MAX_VOICE);
      if ("error" in f) return bad(f.error!);
      const promptId = Number(f.form.get("promptId"));
      const durationSec = Math.max(0, Math.min(3600, Math.round(Number(f.form.get("durationSec")) || 0)));
      const a = unlockedTest(req, await read(), ws.id);
      if (!a) return bad("Enter your PIN again.", 409);
      const prompt = (await read()).voicePrompts.find((p) => p.id === promptId);
      if (!prompt) return bad("Unknown voice prompt.");
      const url = await saveFile("voice", `${a.id}-v${promptId}.webm`, f.bytes);
      return withTest(req, (db, x) => {
        if (x.status !== "in_progress") return "Agree to start first.";
        db.voiceRecordings = db.voiceRecordings.filter((v) => !(v.assessmentId === x.id && v.promptId === promptId));
        db.voiceRecordings.push({ id: newId(), assessmentId: x.id, promptId, prompt: prompt.text, fileUrl: url, durationSec, createdAt: nowIso() });
        return null;
      });
    }

    case "submit":
      return withTest(req, (db, a) => {
        if (a.status !== "in_progress") return "Agree to start first.";
        const answered = db.answers.filter((x) => x.assessmentId === a.id).length;
        const recorded = db.voiceRecordings.filter((v) => v.assessmentId === a.id).length;
        if (answered < db.questions.length) return "Some questions are not answered.";
        if (recorded < db.voicePrompts.length) return "Some voice answers are missing.";
        a.status = "submitted";
        a.submittedAt = nowIso();
        a.pin = null;
        a.unlockHash = null;
        audit(db, null, "assessment.submit", a.id);
        return null;
      });

    default:
      return bad("Not found.", 404);
  }
});
