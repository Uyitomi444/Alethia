import { NextResponse, type NextRequest } from "next/server";
import type { Db, Assessment } from "@/lib/data/store";

export const SERVER_ERROR = "Something went wrong, try again.";

/** Wrap a route handler: any crash becomes a friendly message, never "Internal server error". */
export function handle<C>(fn: (req: NextRequest, ctx: C) => Promise<Response> | Response) {
  return async (req: NextRequest, ctx: C) => {
    try {
      return await fn(req, ctx);
    } catch (e) {
      console.error(`[api] ${req.method} ${req.nextUrl.pathname}:`, e);
      return NextResponse.json({ error: SERVER_ERROR }, { status: 500 });
    }
  };
}

export const bad = (error: string, status = 400) => NextResponse.json({ error }, { status });

export async function jsonBody(req: NextRequest): Promise<Record<string, unknown>> {
  try {
    const b = await req.json();
    return b && typeof b === "object" ? b : {};
  } catch {
    return {};
  }
}

const WAT_MS = 3600_000;
/** "2026-12-01" for the West Africa Time calendar day. */
export const watDay = (iso: string | Date) => new Date(new Date(iso).getTime() + WAT_MS).toISOString().slice(0, 10);

/** Result label used everywhere: Fit / Unfit / Needs review / Waiting. */
export function resultLabel(db: Readonly<Db>, a: Assessment) {
  const d = db.determinations.find((x) => x.assessmentId === a.id);
  if (!d) return "Waiting";
  return d.result === "fit" ? "Fit" : d.result === "unfit" ? "Unfit" : "Needs review";
}

export const STATUS_LABEL: Record<Assessment["status"], string> = {
  scheduled: "Booked",
  checked_in: "Checked in",
  in_progress: "Testing",
  submitted: "Waiting for review",
  reviewed: "Reviewed",
};

export function progressOf(db: Readonly<Db>, assessmentId: string) {
  return {
    answered: db.answers.filter((a) => a.assessmentId === assessmentId).length,
    totalQuestions: db.questions.length,
    recorded: db.voiceRecordings.filter((v) => v.assessmentId === assessmentId).length,
    totalPrompts: db.voicePrompts.length,
  };
}

