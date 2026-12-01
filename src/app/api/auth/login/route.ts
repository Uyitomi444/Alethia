import { NextResponse } from "next/server";
import { read, mutate, audit } from "@/lib/data/store";
import { handle, jsonBody } from "@/lib/api";
import { LOGIN, isLocked, recordFail, clearFails } from "@/lib/limits";
import {
  SESSION_COOKIE, ROLE_HOME, sessionCookie, createSession, checkPassword, dummyCheck,
  publicUser,
} from "@/lib/auth";

const WRONG = "Wrong email or password.";

export const POST = handle(async (req) => {
  const body = await jsonBody(req);
  const email = String(body.email ?? "").trim().toLowerCase();
  const password = String(body.password ?? "");
  if (!email || !password) return NextResponse.json({ error: "Enter your email and password." }, { status: 400 });

  if (await isLocked(LOGIN, email)) {
    return NextResponse.json({ error: "Too many tries. Wait 15 minutes." }, { status: 429 });
  }

  const user = (await read()).users.find((u) => u.email.toLowerCase() === email);
  const ok = user ? checkPassword(password, user.passwordHash) : dummyCheck(password);
  if (!user || !ok) {
    await recordFail(LOGIN, email);
    return NextResponse.json({ error: WRONG }, { status: 401 });
  }

  await clearFails(LOGIN, email);
  const token = await createSession(user.id);
  await mutate((db) => audit(db, user.id, "login"));
  const res = NextResponse.json({ user: publicUser(user), redirect: ROLE_HOME[user.role] });
  res.cookies.set(SESSION_COOKIE, token, sessionCookie);
  return res;
});
