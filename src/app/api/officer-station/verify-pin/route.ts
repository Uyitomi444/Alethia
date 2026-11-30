import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import crypto from "crypto";
import { allowRequest, clientIp } from "@/lib/rateLimit";

export async function POST(request: NextRequest) {
  try {
    // Per-IP limit on PIN guesses (in addition to the 3-attempt lock per session).
    if (!(await allowRequest("verify_pin:ip", clientIp(request), 10, 15 * 60))) {
      return NextResponse.json(
        { success: false, error: "Too many PIN attempts from this workstation. Please call your proctor." },
        { status: 429 }
      );
    }

    const { pin } = await request.json().catch(() => ({}));

    if (typeof pin !== "string" || !/^\d{6}$/.test(pin)) {
      return NextResponse.json({ success: false, error: "6-digit PIN required" }, { status: 400 });
    }

    const admin = createAdminClient();

    // 1. Validate workstation token cookie
    const workstationToken = request.cookies.get("workstation_token")?.value;
    if (!workstationToken) {
      return NextResponse.json({
        success: false,
        error: "This computer is not registered as a workstation.",
      }, { status: 403 });
    }

    const wsTokenHash = crypto.createHash("sha256").update(workstationToken).digest("hex");
    const { data: workstation, error: wsErr } = await admin
      .from("workstations")
      .select("id, center_id")
      .eq("station_token_hash", wsTokenHash)
      .single();

    if (wsErr || !workstation) {
      return NextResponse.json({
        success: false,
        error: "This computer is not registered as a workstation.",
      }, { status: 403 });
    }

    // 2. Find pending session assigned specifically to THIS workstation
    const { data: sessions, error: sessionError } = await admin
      .from("assessment_sessions")
      .select("*, officers(*)")
      .eq("workstation_id", workstation.id)
      .in("status", ["pending", "in_progress"])
      .order("created_at", { ascending: false })
      .limit(1);

    if (sessionError || !sessions || sessions.length === 0) {
      return NextResponse.json({ success: false, error: "No active session found for this workstation." }, { status: 404 });
    }

    const targetSession = sessions[0];

    // Check lockout
    if (targetSession.status === "locked" || (targetSession.pin_attempts ?? 0) >= 3) {
      return NextResponse.json(
        { success: false, locked: true, error: "Workstation is locked due to 3 failed attempts. Please call your proctor." },
        { status: 423 }
      );
    }

    // Check expiry
    const now = Date.now();
    const expiry = new Date(targetSession.pin_expires_at).getTime();
    if (expiry < now) {
      return NextResponse.json(
        { success: false, error: "Access PIN has expired. Please request a new PIN from the center proctor." },
        { status: 410 }
      );
    }

    // Verify PIN
    const hashedPin = crypto.createHash("sha256").update(pin).digest("hex");
    const isMatch = hashedPin === targetSession.pin_hash;

    if (!isMatch) {
      const attempts = (targetSession.pin_attempts ?? 0) + 1;
      const isLocked = attempts >= 3;
      await admin
        .from("assessment_sessions")
        .update({
          pin_attempts: attempts,
          status: isLocked ? "locked" : targetSession.status,
          last_activity_at: new Date().toISOString(),
        })
        .eq("id", targetSession.id);

      return NextResponse.json(
        {
          success: false,
          locked: isLocked,
          attemptsRemaining: Math.max(0, 3 - attempts),
          error: isLocked ? "Station locked. 3 failed attempts. Contact proctor." : `Invalid PIN. ${3 - attempts} attempt(s) remaining.`,
        },
        { status: 401 }
      );
    }

    // PIN valid: mark session in_progress and set station token cookie
    const token = crypto.randomBytes(32).toString("hex");
    const tokenHash = crypto.createHash("sha256").update(token).digest("hex");

    await admin
      .from("assessment_sessions")
      .update({
        pin_used_at: new Date().toISOString(),
        started_at: targetSession.started_at || new Date().toISOString(),
        status: "in_progress",
        last_activity_at: new Date().toISOString(),
        station_token_hash: tokenHash,
        pin_attempts: 0,
      })
      .eq("id", targetSession.id);

    // Update officer status
    await admin.from("officers").update({ status: "in_progress" }).eq("id", targetSession.officer_id);

    // Update workstation status
    if (targetSession.workstation_id) {
      await admin
        .from("workstations")
        .update({ status: "in_progress", updated_at: new Date().toISOString() })
        .eq("id", targetSession.workstation_id);
    }

    // Set httpOnly, Secure, SameSite=Strict cookie (90 min session token)
    const cookieOptions = {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict" as const,
      maxAge: 90 * 60,
      path: "/",
    };
    const response = NextResponse.json({
      success: true,
      sessionId: targetSession.id,
      officer: {
        id: (targetSession.officers as any)?.id,
        name: (targetSession.officers as any)?.full_name,
        badge: (targetSession.officers as any)?.service_no,
        rank: (targetSession.officers as any)?.rank,
        unit: (targetSession.officers as any)?.unit,
        agency: (targetSession.officers as any)?.agency_id,
      },
    });
    response.cookies.set("station_token", token, cookieOptions);
    return response;
  } catch (err: any) {
    console.error("PIN verify error:", err);
    return NextResponse.json({ success: false, error: "Internal server error" }, { status: 500 });
  }
}
