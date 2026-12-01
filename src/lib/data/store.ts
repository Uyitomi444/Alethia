/**
 * The ONLY data layer. Every API route reads and writes through this file.
 * Today it keeps everything in data/db.json and files in data/uploads/.
 * To move to a real database later, re-implement the exported functions here.
 */
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";

export type Role = "agency" | "proctor" | "psychiatrist";
export type AssessmentStatus = "scheduled" | "checked_in" | "in_progress" | "submitted" | "reviewed";
export type Result = "fit" | "unfit" | "needs_review";

export interface User { id: string; email: string; passwordHash: string; role: Role; name: string; agencyId?: string; centerId?: string; license?: string }
export interface Agency { id: string; name: string }
export interface Center { id: string; name: string; address: string }
export interface Officer { id: string; agencyId: string; fullName: string; serviceNumber: string; rank: string; photoUrl: string | null; createdAt: string }
export interface Workstation { id: string; centerId: string; label: string; registrationToken: string | null; lastSeenAt: string | null }
export interface Assessment {
  id: string; officerId: string; centerId: string; workstationId: string | null; scheduledFor: string;
  status: AssessmentStatus; pin: string | null; checkedInAt: string | null; consentedAt: string | null;
  startedAt: string | null; submittedAt: string | null; photoFile: string | null;
  /** sha256 of the token the station gets after a correct PIN. Required for every test action. */
  unlockHash?: string | null;
  /** Message for the proctor, e.g. the officer said "This isn't me". */
  alert?: string | null;
}
export interface Answer { id: string; assessmentId: string; questionId: number; answer: string; createdAt: string }
export interface VoiceRecording { id: string; assessmentId: string; promptId: number; prompt: string; fileUrl: string; durationSec?: number; createdAt: string }
export interface Determination { id: string; assessmentId: string; psychiatristId: string; result: Result; notes: string; signedAt: string; certificateNumber: string | null }
export interface AuditEntry { id: string; userId: string | null; action: string; details: string; createdAt: string }
export interface Session { token: string; userId: string; expiresAt: string }
export interface Question { id: number; domain: string; text: string; direction: "positive" | "negative" }
export interface VoicePrompt { id: number; text: string }

export interface Db {
  meta: { seedBaseDate: string };
  users: User[]; agencies: Agency[]; centers: Center[]; officers: Officer[]; workstations: Workstation[];
  assessments: Assessment[]; answers: Answer[]; voiceRecordings: VoiceRecording[]; determinations: Determination[];
  auditLog: AuditEntry[]; sessions: Session[]; questions: Question[]; voicePrompts: VoicePrompt[];
}

const DATA_DIR = path.join(process.cwd(), "data");
const DB_FILE = path.join(DATA_DIR, "db.json");
const SEED_FILE = path.join(DATA_DIR, "seed.json");
export const UPLOAD_DIR = path.join(DATA_DIR, "uploads");

// ---------- load / save ----------

const cache = globalThis as unknown as { __alethiaDb?: { db: Db; mtime: number } };

/** Copy seed.json to db.json, moving every date so the seed's "today" becomes the real today. */
export function resetFromSeed() {
  const seed = JSON.parse(fs.readFileSync(SEED_FILE, "utf8")) as Db;
  const base = new Date(seed.meta.seedBaseDate + "T00:00:00Z").getTime();
  const now = new Date();
  const today = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  const shift = today - base;
  const shifted = JSON.parse(JSON.stringify(seed), (_k, v) =>
    typeof v === "string" && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?Z$/.test(v)
      ? new Date(new Date(v).getTime() + shift).toISOString()
      : v
  ) as Db;
  shifted.meta.seedBaseDate = new Date(today).toISOString().slice(0, 10);
  writeDb(shifted);
  return shifted;
}

function writeDb(db: Db) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const tmp = DB_FILE + ".tmp";
  fs.writeFileSync(tmp, JSON.stringify(db, null, 2));
  fs.renameSync(tmp, DB_FILE);
  cache.__alethiaDb = { db, mtime: fs.statSync(DB_FILE).mtimeMs };
}

function readDb(): Db {
  if (!fs.existsSync(DB_FILE)) return resetFromSeed();
  const mtime = fs.statSync(DB_FILE).mtimeMs;
  if (cache.__alethiaDb && cache.__alethiaDb.mtime === mtime) return cache.__alethiaDb.db;
  const db = JSON.parse(fs.readFileSync(DB_FILE, "utf8")) as Db;
  cache.__alethiaDb = { db, mtime };
  return db;
}

/** Read-only snapshot. Do not mutate; use mutate() to change data. */
export function read(): Readonly<Db> {
  return readDb();
}

/** Change data and save it to disk straight away. */
export function mutate<T>(fn: (db: Db) => T): T {
  const db = structuredClone(readDb());
  const out = fn(db);
  writeDb(db);
  return out;
}

export const newId = () => crypto.randomUUID();
export const nowIso = () => new Date().toISOString();

export function audit(db: Db, userId: string | null, action: string, details = "") {
  db.auditLog.push({ id: newId(), userId, action, details, createdAt: nowIso() });
}

// ---------- files (data/uploads) ----------

const SAFE = /^[a-z]+\/[A-Za-z0-9._-]+$/;

/** Save a file under data/uploads/<folder>/<name>. Returns the URL that serves it. */
export function saveFile(folder: "photos" | "voice" | "certificates", name: string, bytes: Buffer): string {
  const rel = `${folder}/${name}`;
  if (!SAFE.test(rel)) throw new Error("Bad file name");
  fs.mkdirSync(path.join(UPLOAD_DIR, folder), { recursive: true });
  fs.writeFileSync(path.join(UPLOAD_DIR, rel), bytes);
  return `/api/files/${rel}`;
}

export function readFile(rel: string): Buffer | null {
  if (!SAFE.test(rel)) return null;
  const p = path.join(UPLOAD_DIR, rel);
  return fs.existsSync(p) ? fs.readFileSync(p) : null;
}
