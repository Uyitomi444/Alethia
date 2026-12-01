import { NextResponse } from "next/server";
import { handle } from "@/lib/api";
import { read } from "@/lib/data/store";
import { SESSION_COOKIE, userFromToken, publicUser } from "@/lib/auth";

export const GET = handle(async (req) => {
  const user = await userFromToken(req.cookies.get(SESSION_COOKIE)?.value);
  if (!user) return NextResponse.json({ error: "Please sign in." }, { status: 401 });
  const db = await read();
  const place =
    db.agencies.find((a) => a.id === user.agencyId)?.name ?? db.centers.find((c) => c.id === user.centerId)?.name ?? null;
  return NextResponse.json({ user: { ...publicUser(user), place } });
});
