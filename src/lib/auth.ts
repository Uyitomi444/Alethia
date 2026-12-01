import crypto from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { read, mutate, newId, type Role, type User } from "@/lib/data/store";

export const SESSION_COOKIE = "alethia_session";
const SESSION_HOURS = 12;

export const ROLE_HOME: Record<Role, string> = {
  agency: "/agency",
  proctor: "/proctor",
  psychiatrist: "/psychiatrist",
};

export { hashPassword, checkPassword, dummyCheck } from "@/lib/password";

// ---------- sessions ----------

export async function createSession(userId: string) {
  const token = crypto.randomBytes(32).toString("hex");
  const expiresAt = new Date(Date.now() + SESSION_HOURS * 3600_000).toISOString();
  await mutate((db) => {
    const now = Date.now();
    db.sessions = db.sessions.filter((s) => new Date(s.expiresAt).getTime() > now);
    db.sessions.push({ token, userId, expiresAt });
  });
  return token;
}

export async function destroySession(token: string | undefined) {
  if (!token) return;
  await mutate((db) => {
    db.sessions = db.sessions.filter((s) => s.token !== token);
  });
}

export async function userFromToken(token: string | undefined): Promise<User | null> {
  if (!token) return null;
  const db = await read();
  const s = db.sessions.find((x) => x.token === token);
  if (!s || new Date(s.expiresAt).getTime() < Date.now()) return null;
  return db.users.find((u) => u.id === s.userId) ?? null;
}

export const sessionCookie = {
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
  path: "/",
  maxAge: SESSION_HOURS * 3600,
};

/** For API routes: the logged-in user with one of the roles, or an error response to return. */
export async function requireRole(request: NextRequest, ...roles: Role[]): Promise<{ user: User } | { error: NextResponse }> {
  const user = await userFromToken(request.cookies.get(SESSION_COOKIE)?.value);
  if (!user) return { error: NextResponse.json({ error: "Please sign in." }, { status: 401 }) };
  if (!roles.includes(user.role)) return { error: NextResponse.json({ error: "Not allowed." }, { status: 403 }) };
  return { user };
}

export const publicUser = (u: User) => ({ id: u.id, email: u.email, name: u.name, role: u.role });

// ---------- login lockout (in memory, per email) ----------

const fails = new Map<string, { count: number; until: number }>();
const MAX_FAILS = 5;
const LOCK_MS = 15 * 60_000;

export function isLocked(email: string) {
  const f = fails.get(email);
  return !!f && f.until > Date.now();
}
export function recordFail(email: string) {
  const f = fails.get(email) ?? { count: 0, until: 0 };
  f.count += 1;
  if (f.count >= MAX_FAILS) {
    f.until = Date.now() + LOCK_MS;
    f.count = 0;
  }
  fails.set(email, f);
}
export const clearFails = (email: string) => fails.delete(email);

export { newId };
