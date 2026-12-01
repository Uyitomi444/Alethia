import { NextResponse } from "next/server";
import { handle } from "@/lib/api";
import { SESSION_COOKIE, destroySession } from "@/lib/auth";

export const POST = handle(async (req) => {
  await destroySession(req.cookies.get(SESSION_COOKIE)?.value);
  const res = NextResponse.json({ ok: true });
  res.cookies.set(SESSION_COOKIE, "", { path: "/", maxAge: 0 });
  return res;
});
