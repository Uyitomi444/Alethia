/**
 * The ONLY data layer. Every API route reads and writes through this file.
 *
 * Two backends, picked automatically:
 * - Hosted (Vercel): Upstash Redis over its REST API, when KV_REST_API_URL + KV_REST_API_TOKEN
 *   (or UPSTASH_REDIS_REST_URL + UPSTASH_REDIS_REST_TOKEN) are set. Data and uploaded files both live there.
 * - Local: data/db.json and data/uploads/ (used by `npm run dev` and `npm run reset-data`).
 */
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import seedJson from "../../../data/seed.json";
import { certificatePdf, demoWav } from "@/lib/documents";
import { formatDateTimeWAT } from "@/lib/assessment";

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
export const UPLOAD_DIR = path.join(DATA_DIR, "uploads");

// ---------- backend: Upstash Redis (REST) ----------

const REDIS_URL = process.env.KV_REST_API_URL ?? process.env.UPSTASH_REDIS_REST_URL;
const REDIS_TOKEN = process.env.KV_REST_API_TOKEN ?? process.env.UPSTASH_REDIS_REST_TOKEN;
export const usingRedis = !!(REDIS_URL && REDIS_TOKEN);
const K_DB = "alethia:db";
const K_VER = "alethia:ver";
const K_FILE = "alethia:file:";

export async function redis(commands: (string | number)[][]): Promise<unknown[]> {
  const res = await fetch(`${REDIS_URL}/pipeline`, {
    method: "POST",
    headers: { Authorization: `Bearer ${REDIS_TOKEN}`, "Content-Type": "application/json" },
    body: JSON.stringify(commands),
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`Redis error ${res.status}`);
  const out = (await res.json()) as { result?: unknown; error?: string }[];
  const err = out.find((r) => r.error);
  if (err) throw new Error(`Redis error: ${err.error}`);
  return out.map((r) => r.result);
}

/** Save only if nobody else saved since we read (optimistic lock). */
const CAS = `if (redis.call('GET', KEYS[2]) or '0') == ARGV[1] then
  redis.call('SET', KEYS[1], ARGV[2]); redis.call('INCR', KEYS[2]); return 1 end return 0`;

// ---------- load / save ----------

const cache = globalThis as unknown as { __alethiaDb?: { db: Db; mtime: number } };

/** Fresh demo data: the seed with every date moved so the seed's "today" becomes the real today. */
function shiftedSeed(): Db {
  const seed = seedJson as unknown as Db;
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
  return shifted;
}

/** Replace all data with the demo seed, and rebuild the demo files (voice clips, certificate PDFs). */
export async function resetFromSeed(): Promise<Db> {
  const db = shiftedSeed();
  if (usingRedis) await redis([["SET", K_DB, JSON.stringify(db)], ["INCR", K_VER]]);
  else writeLocal(db);
  await seedDemoFiles(db);
  return db;
}

function writeLocal(db: Db) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const tmp = DB_FILE + ".tmp";
  fs.writeFileSync(tmp, JSON.stringify(db, null, 2));
  fs.renameSync(tmp, DB_FILE);
  cache.__alethiaDb = { db, mtime: fs.statSync(DB_FILE).mtimeMs };
}

async function load(): Promise<{ db: Db; ver: string }> {
  if (usingRedis) {
    const [raw, ver] = (await redis([["GET", K_DB], ["GET", K_VER]])) as [string | null, string | null];
    if (!raw) return { db: await resetFromSeed(), ver: "" }; // first run on a new store
    return { db: JSON.parse(raw) as Db, ver: ver ?? "0" };
  }
  if (!fs.existsSync(DB_FILE)) return { db: await resetFromSeed(), ver: "" };
  const mtime = fs.statSync(DB_FILE).mtimeMs;
  if (cache.__alethiaDb && cache.__alethiaDb.mtime === mtime) return { db: cache.__alethiaDb.db, ver: "" };
  const db = JSON.parse(fs.readFileSync(DB_FILE, "utf8")) as Db;
  cache.__alethiaDb = { db, mtime };
  return { db, ver: "" };
}

/** Read-only snapshot. Do not mutate; use mutate() to change data. */
export async function read(): Promise<Readonly<Db>> {
  return (await load()).db;
}

/** Change data and save it straight away. Retries if someone else saved at the same moment. */
export async function mutate<T>(fn: (db: Db) => T): Promise<T> {
  for (let attempt = 0; attempt < 8; attempt++) {
    const { db: current, ver } = await load();
    const db = structuredClone(current);
    const out = fn(db);
    if (!usingRedis) {
      writeLocal(db);
      return out;
    }
    const [ok] = (await redis([["EVAL", CAS, 2, K_DB, K_VER, ver || "0", JSON.stringify(db)]])) as [number];
    if (ok === 1) return out;
    await new Promise((r) => setTimeout(r, 20 + Math.random() * 80));
  }
  throw new Error("Busy, try again");
}

export const newId = () => crypto.randomUUID();
export const nowIso = () => new Date().toISOString();

export function audit(db: Db, userId: string | null, action: string, details = "") {
  db.auditLog.push({ id: newId(), userId, action, details, createdAt: nowIso() });
}

// ---------- files ----------

const SAFE = /^[a-z]+\/[A-Za-z0-9._-]+$/;

/** Save a file (data/uploads/<folder>/<name>, or Redis when hosted). Returns the URL that serves it. */
export async function saveFile(folder: "photos" | "voice" | "certificates", name: string, bytes: Buffer): Promise<string> {
  const rel = `${folder}/${name}`;
  if (!SAFE.test(rel)) throw new Error("Bad file name");
  if (usingRedis) {
    await redis([["SET", K_FILE + rel, bytes.toString("base64")]]);
  } else {
    fs.mkdirSync(path.join(UPLOAD_DIR, folder), { recursive: true });
    fs.writeFileSync(path.join(UPLOAD_DIR, rel), bytes);
  }
  return `/api/files/${rel}`;
}

export async function readFile(rel: string): Promise<Buffer | null> {
  if (!SAFE.test(rel)) return null;
  if (usingRedis) {
    const [b64] = (await redis([["GET", K_FILE + rel]])) as [string | null];
    return b64 ? Buffer.from(b64, "base64") : null;
  }
  const p = path.join(UPLOAD_DIR, rel);
  return fs.existsSync(p) ? fs.readFileSync(p) : null;
}

// ---------- demo files for the seed ----------

async function seedDemoFiles(db: Db) {
  if (!usingRedis) fs.rmSync(UPLOAD_DIR, { recursive: true, force: true });
  for (const v of db.voiceRecordings) {
    await saveFile("voice", path.basename(v.fileUrl), demoWav(300 + v.promptId * 80));
  }
  for (const d of db.determinations) {
    if (!d.certificateNumber) continue;
    const a = db.assessments.find((x) => x.id === d.assessmentId)!;
    const o = db.officers.find((x) => x.id === a.officerId)!;
    const psych = db.users.find((u) => u.id === d.psychiatristId)!;
    const valid = new Date(d.signedAt);
    valid.setFullYear(valid.getFullYear() + 1);
    await saveFile("certificates", `${d.certificateNumber}.pdf`, certificatePdf({
      certificateNumber: d.certificateNumber, officerName: o.fullName, serviceNumber: o.serviceNumber, rank: o.rank,
      agency: db.agencies.find((g) => g.id === o.agencyId)!.name, center: db.centers.find((c) => c.id === a.centerId)!.name,
      psychiatrist: psych.name, license: psych.license, signedAt: formatDateTimeWAT(d.signedAt), validUntil: formatDateTimeWAT(valid),
    }));
  }
}
