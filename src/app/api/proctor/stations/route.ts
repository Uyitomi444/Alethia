import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { logAuditEvent } from "@/lib/audit";
import crypto from "crypto";

type ProctorContext =
  | { ok: true; userId: string; centerId: string }
  | { ok: false; res: NextResponse };

async function requireProctor(): Promise<ProctorContext> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return { ok: false, res: NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 }) };
  }
  const admin = createAdminClient();
  const { data: profile } = await admin
    .from("profiles")
    .select("role, center_id, active")
    .eq("id", user.id)
    .maybeSingle();
  if (!profile || profile.role !== "proctor" || !profile.active) {
    return {
      ok: false,
      res: NextResponse.json({ success: false, error: "Forbidden: Proctor access required" }, { status: 403 }),
    };
  }
  if (!profile.center_id) {
    return {
      ok: false,
      res: NextResponse.json(
        { success: false, error: "Your proctor account is not assigned to a CBT center." },
        { status: 409 }
      ),
    };
  }
  return { ok: true, userId: user.id, centerId: profile.center_id };
}

const SESSION_TO_STATION_STATUS: Record<string, string> = {
  pending: "PIN Entry",
  in_progress: "In Questionnaire",
};

export async function GET() {
  try {
    const ctx = await requireProctor();
    if (!ctx.ok) return ctx.res;
    const admin = createAdminClient();

    const { data: stations, error: stationErr } = await admin
      .from("workstations")
      .select("id, label, status, station_token_hash, updated_at")
      .eq("center_id", ctx.centerId)
      .order("label", { ascending: true });
    if (stationErr) throw new Error(stationErr.message);

    const stationIds = (stations || []).map((s) => s.id);
    const { data: activeSessions, error: sessErr } = stationIds.length
      ? await admin
          .from("assessment_sessions")
          .select("id, status, workstation_id, started_at, created_at, officers(full_name, service_no)")
          .in("workstation_id", stationIds)
          .in("status", ["pending", "in_progress"])
          .order("created_at", { ascending: false })
      : { data: [], error: null };
    if (sessErr) throw new Error(sessErr.message);

    const { data: candidates, error: candErr } = await admin
      .from("officers")
      .select("id, full_name, rank, service_no, unit, status, center_id, agencies(name)")
      .in("status", ["scheduled", "in_progress"])
      .or(`center_id.is.null,center_id.eq.${ctx.centerId}`)
      .order("created_at", { ascending: false });
    if (candErr) throw new Error(candErr.message);

    return NextResponse.json({
      success: true,
      stations: (stations || []).map((st) => {
        const session = (activeSessions || []).find((s) => s.workstation_id === st.id) as any;
        return {
          id: st.id,
          label: st.label,
          registered: Boolean(st.station_token_hash),
          status: session ? SESSION_TO_STATION_STATUS[session.status] ?? "Idle" : "Idle",
          sessionId: session?.id ?? null,
          officer: session?.officers?.full_name ?? null,
          svc: session?.officers?.service_no ?? null,
          since: session ? session.started_at || session.created_at : null,
        };
      }),
      candidates: (candidates || []).map((c: any) => ({
        id: c.id,
        name: c.full_name,
        rank: c.rank,
        badge: c.service_no,
        unit: c.unit,
        agency: c.agencies?.name ?? null,
        status: c.status,
      })),
    });
  } catch (err) {
    console.error("Proctor stations GET error:", err);
    return NextResponse.json({ success: false, error: "Failed to load center data" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const ctx = await requireProctor();
    if (!ctx.ok) return ctx.res;
    const admin = createAdminClient();

    const { officerId, workstationId } = await request.json();
    if (!officerId || !workstationId) {
      return NextResponse.json(
        { success: false, error: "Officer ID and Workstation ID are required" },
        { status: 400 }
      );
    }

    const { data: ws } = await admin
      .from("workstations")
      .select("id, center_id")
      .eq("id", workstationId)
      .maybeSingle();
    if (!ws || ws.center_id !== ctx.centerId) {
      return NextResponse.json({ success: false, error: "Workstation not found at your center" }, { status: 404 });
    }

    const { data: busy } = await admin
      .from("assessment_sessions")
      .select("id")
      .eq("workstation_id", workstationId)
      .in("status", ["pending", "in_progress"])
      .limit(1);
    if (busy && busy.length) {
      return NextResponse.json({ success: false, error: "Workstation is already in use" }, { status: 409 });
    }

    const { data: officer } = await admin
      .from("officers")
      .select("id, status")
      .eq("id", officerId)
      .maybeSingle();
    if (!officer || !["scheduled", "in_progress"].includes(officer.status)) {
      return NextResponse.json({ success: false, error: "Officer is not eligible for check-in" }, { status: 409 });
    }

    // Supersede any earlier open session for this officer (e.g. reassignment).
    await admin
      .from("assessment_sessions")
      .update({ status: "expired", station_token_hash: null })
      .eq("officer_id", officerId)
      .in("status", ["pending", "in_progress"]);

    const rawPin = String(crypto.randomInt(100000, 1000000));
    const pinHash = crypto.createHash("sha256").update(rawPin).digest("hex");
    const pinExpiresAt = new Date(Date.now() + 30 * 60 * 1000).toISOString();

    const { data: newSession, error: sessionErr } = await admin
      .from("assessment_sessions")
      .insert({
        officer_id: officerId,
        workstation_id: workstationId,
        proctor_id: ctx.userId,
        pin_hash: pinHash,
        pin_expires_at: pinExpiresAt,
        status: "pending",
      })
      .select()
      .single();
    if (sessionErr || !newSession) {
      console.error("Session creation error:", sessionErr?.message);
      return NextResponse.json({ success: false, error: "Failed to create assessment session" }, { status: 500 });
    }

    const now = new Date().toISOString();
    await admin
      .from("officers")
      .update({ status: "in_progress", center_id: ctx.centerId, updated_at: now })
      .eq("id", officerId);
    await admin.from("workstations").update({ status: "PIN Entry", updated_at: now }).eq("id", workstationId);

    await logAuditEvent({
      actorId: ctx.userId,
      action: "PROCTOR_CHECKIN_PIN_GENERATED",
      entity: "assessment_sessions",
      entityId: newSession.id,
      metadata: { officerId, workstationId },
      ip: request.headers.get("x-forwarded-for")?.split(",")[0] || null,
    });

    return NextResponse.json({
      success: true,
      sessionId: newSession.id,
      pin: rawPin,
      expiresAt: pinExpiresAt,
    });
  } catch (err) {
    console.error("Proctor check-in error:", err);
    return NextResponse.json({ success: false, error: "Internal server error" }, { status: 500 });
  }
}

/** Reset a workstation to idle, expiring any open session on it. */
export async function PATCH(request: NextRequest) {
  try {
    const ctx = await requireProctor();
    if (!ctx.ok) return ctx.res;
    const admin = createAdminClient();

    const { workstationId } = await request.json();
    if (!workstationId) {
      return NextResponse.json({ success: false, error: "Workstation ID is required" }, { status: 400 });
    }

    const { data: ws } = await admin
      .from("workstations")
      .select("id, center_id")
      .eq("id", workstationId)
      .maybeSingle();
    if (!ws || ws.center_id !== ctx.centerId) {
      return NextResponse.json({ success: false, error: "Workstation not found at your center" }, { status: 404 });
    }

    const { data: expired } = await admin
      .from("assessment_sessions")
      .update({ status: "expired", station_token_hash: null })
      .eq("workstation_id", workstationId)
      .in("status", ["pending", "in_progress"])
      .select("id, officer_id");

    const now = new Date().toISOString();
    for (const s of expired || []) {
      await admin
        .from("officers")
        .update({ status: "scheduled", updated_at: now })
        .eq("id", s.officer_id)
        .eq("status", "in_progress");
    }
    await admin.from("workstations").update({ status: "idle", updated_at: now }).eq("id", workstationId);

    await logAuditEvent({
      actorId: ctx.userId,
      action: "PROCTOR_STATION_RESET",
      entity: "workstations",
      entityId: workstationId,
      metadata: { expiredSessions: (expired || []).map((s) => s.id) },
      ip: request.headers.get("x-forwarded-for")?.split(",")[0] || null,
    });

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("Proctor station reset error:", err);
    return NextResponse.json({ success: false, error: "Internal server error" }, { status: 500 });
  }
}
