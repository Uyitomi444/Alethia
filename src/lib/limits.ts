/**
 * Lockout counters (wrong passwords, PINs, Staff exit codes).
 * With Redis configured they live in Redis, so every Vercel server sees the same counts.
 * Locally they live in memory.
 */
import crypto from "node:crypto";
import { redis, usingRedis } from "@/lib/data/store";

export type Limit = { name: string; max: number; windowMs: number; lockMs: number };

/** Staff sign-in: 5 wrong tries → locked 15 minutes (per email). */
export const LOGIN: Limit = { name: "login", max: 5, windowMs: 15 * 60_000, lockMs: 15 * 60_000 };
/** Officer PIN: 10 wrong tries → locked 15 minutes (per station). */
export const PIN: Limit = { name: "pin", max: 10, windowMs: 15 * 60_000, lockMs: 15 * 60_000 };
/** Staff exit code: 5 wrong tries → locked 1 minute (per station). */
export const STAFF_EXIT: Limit = { name: "exit", max: 5, windowMs: 15 * 60_000, lockMs: 60_000 };

// Keys are hashed so emails are never stored in plain text.
const keys = (l: Limit, id: string) => {
  const h = crypto.createHash("sha256").update(id).digest("hex").slice(0, 32);
  return { fails: `alethia:limit:${l.name}:fails:${h}`, lock: `alethia:limit:${l.name}:lock:${h}` };
};

// ---------- memory (local) ----------
const mem = globalThis as unknown as { __alethiaLimits?: Map<string, { n: number; exp: number }> };
const store = (mem.__alethiaLimits ??= new Map());
const memGet = (k: string) => {
  const v = store.get(k);
  if (v && v.exp <= Date.now()) store.delete(k);
  return v && v.exp > Date.now() ? v : null;
};

/** Is this id locked out right now? */
export async function isLocked(l: Limit, id: string): Promise<boolean> {
  const k = keys(l, id);
  if (!usingRedis) return !!memGet(k.lock);
  const [exists] = (await redis([["EXISTS", k.lock]])) as [number];
  return exists === 1;
}

/** Count a wrong try. Returns true if this try caused (or hit) a lock. */
export async function recordFail(l: Limit, id: string): Promise<boolean> {
  const k = keys(l, id);
  let n: number;
  if (!usingRedis) {
    const cur = memGet(k.fails) ?? { n: 0, exp: Date.now() + l.windowMs };
    n = cur.n + 1;
    store.set(k.fails, { n, exp: cur.exp });
  } else {
    // INCR is atomic: each try gets its own number, on every server.
    [n] = (await redis([["INCR", k.fails], ["PEXPIRE", k.fails, l.windowMs, "NX"]])) as [number];
  }
  if (n < l.max) return false;
  if (!usingRedis) {
    store.set(k.lock, { n: 1, exp: Date.now() + l.lockMs });
    store.delete(k.fails);
  } else {
    await redis([["SET", k.lock, "1", "PX", l.lockMs], ["DEL", k.fails]]);
  }
  return true;
}

/** Forget wrong tries after a success. */
export async function clearFails(l: Limit, id: string) {
  const k = keys(l, id);
  if (!usingRedis) store.delete(k.fails);
  else await redis([["DEL", k.fails]]);
}
