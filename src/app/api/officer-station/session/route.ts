import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getSessionProgress, resumeStepFor, sha256 } from "@/lib/officerStation";

const OFFICER_SELECT = "officers(id, full_name, rank, service_no, unit, agencies(name))";

export async function GET(request: NextRequest) {
  try {
    const admin = createAdminClient();

    // 1. This browser must be a registered workstation.
    const workstationToken = request.cookies.get("workstation_token")?.value;
    const { data: workstation } = workstationToken
      ? await admin
          .from("workstations")
          .select("id, label, centers(name)")
          .eq("station_token_hash", sha256(workstationToken))
          .maybeSingle()
      : { data: null };

    if (!workstation) {
      return NextResponse.json({
        success: true,
        registered: false,
        hasSession: false,
        status: "unregistered",
        error: "This computer is not registered as a workstation.",
      });
    }

    const wsMeta = {
      id: workstation.id,
      label: workstation.label,
      centerName: (workstation.centers as { name?: string } | null)?.name ?? null,
    };

    // 2. Latest open session on THIS workstation.
    const { data: sessions, error: sessErr } = await admin
      .from("assessment_sessions")
      .select(`id, status, pin_expires_at, station_token_hash, consented_at, ${OFFICER_SELECT}`)
      .eq("workstation_id", workstation.id)
      .in("status", ["pending", "in_progress", "locked"])
      .order("created_at", { ascending: false })
      .limit(1);

    if (sessErr) {
      // Never report "waiting" on a DB error: the station would treat that as the session ending.
      console.error("Officer station session query error:", sessErr.message);
      return NextResponse.json({ success: false, error: "Session lookup failed" }, { status: 500 });
    }

    const s = sessions?.[0] as any;
    if (!s) {
      return NextResponse.json({ success: true, registered: true, hasSession: false, status: "waiting", workstation: wsMeta });
    }

    if (s.status === "locked") {
      return NextResponse.json({ success: true, registered: true, hasSession: true, status: "locked", workstation: wsMeta });
    }

    if (s.status === "pending") {
      const expired = new Date(s.pin_expires_at).getTime() < Date.now();
      return NextResponse.json({
        success: true,
        registered: true,
        hasSession: true,
        status: expired ? "expired" : "pending",
        workstation: wsMeta,
      });
    }

    // in_progress: officer data and progress only for the browser holding the station token.
    const stationToken = request.cookies.get("station_token")?.value;
    if (!stationToken || sha256(stationToken) !== s.station_token_hash) {
      return NextResponse.json({
        success: true,
        registered: true,
        hasSession: true,
        status: "token_missing",
        workstation: wsMeta,
      });
    }

    const progress = await getSessionProgress(s.id, s.consented_at);
    return NextResponse.json({
      success: true,
      registered: true,
      hasSession: true,
      status: "in_progress",
      sessionId: s.id,
      workstation: wsMeta,
      officer: s.officers,
      progress,
      resumeStep: resumeStepFor(progress),
    });
  } catch (err) {
    console.error("Officer station session check error:", err);
    return NextResponse.json({ success: false, error: "Internal server error" }, { status: 500 });
  }
}
