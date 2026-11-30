import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { logAuditEvent } from "@/lib/audit";
import type { OfficerStatus } from "@/lib/supabase/types";

const STATUS_LABEL: Record<OfficerStatus, string> = {
  scheduled: "Scheduled",
  in_progress: "In progress",
  awaiting_review: "Awaiting review",
  certified_fit: "Certified fit",
  referred: "Referred",
};

export async function GET(request: NextRequest) {
  try {
    const supabase = await createClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    const admin = createAdminClient();
    const { data: profile } = await admin
      .from("profiles")
      .select("role, agency_id")
      .eq("id", user.id)
      .single();

    if (!profile || profile.role !== "agency_admin") {
      return NextResponse.json({ success: false, error: "Forbidden: Agency Admin access required" }, { status: 403 });
    }

    if (!profile.agency_id) {
      return NextResponse.json(
        { success: false, error: "Your account is not linked to an agency." },
        { status: 409 }
      );
    }

    const { data: officers, error } = await admin
      .from("officers")
      .select(
        "id, full_name, rank, service_no, unit, status, scheduled_at, created_at, centers(name), determinations(outcome, limitations, issued_at, due_at, certificate_no, psychiatrist_id)"
      )
      .eq("agency_id", profile.agency_id)
      .order("created_at", { ascending: false });

    if (error) {
      console.error("Agency roster error:", error.message);
      return NextResponse.json({ success: false, error: "Failed to load roster" }, { status: 500 });
    }

    const latestDet = (o: any) =>
      [...(o.determinations || [])].sort(
        (a: any, b: any) => new Date(b.issued_at).getTime() - new Date(a.issued_at).getTime()
      )[0];

    // Reviewer names come from profiles (determinations.psychiatrist_id -> auth.users).
    const psychIds = Array.from(
      new Set((officers || []).map((o) => latestDet(o)?.psychiatrist_id).filter(Boolean))
    ) as string[];
    const { data: psychs } = psychIds.length
      ? await admin.from("profiles").select("id, full_name, mdcn_number").in("id", psychIds)
      : { data: [] as { id: string; full_name: string; mdcn_number: string | null }[] };
    const reviewerName = (id: string | null) => {
      const p = (psychs || []).find((x) => x.id === id);
      if (!p) return null;
      return p.mdcn_number ? `${p.full_name} (MDCN ${p.mdcn_number})` : p.full_name;
    };

    const { data: centers } = await admin.from("centers").select("id, name, state").order("name");

    return NextResponse.json({
      success: true,
      centers: centers || [],
      officers: (officers || []).map((o: any) => {
        const det = latestDet(o);
        return {
          id: o.id,
          name: o.full_name,
          rank: o.rank,
          badge: o.service_no,
          unit: o.unit,
          status: STATUS_LABEL[o.status as OfficerStatus] ?? o.status,
          assignedCenter: o.centers?.name ?? null,
          assignedDate: o.scheduled_at || o.created_at,
          determination: det ? (det.outcome === "fit" ? "FIT" : "REFERRED") : null,
          limitations: det?.limitations ?? null,
          reviewedBy: det ? reviewerName(det.psychiatrist_id) : null,
          issueDate: det?.issued_at ?? null,
          expiresDate: det?.due_at ?? null,
          certNumber: det?.certificate_no ?? null,
        };
      }),
    });
  } catch (err: any) {
    console.error("Roster GET error:", err);
    return NextResponse.json({ success: false, error: "Internal server error" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    const admin = createAdminClient();
    const { data: profile } = await admin
      .from("profiles")
      .select("role, agency_id")
      .eq("id", user.id)
      .single();

    if (!profile || profile.role !== "agency_admin") {
      return NextResponse.json({ success: false, error: "Forbidden" }, { status: 403 });
    }

    const body = await request.json();
    const { name, rank, badge, unit, centerId } = body;

    if (!name || !badge || !unit) {
      return NextResponse.json({ success: false, error: "Name, badge, and unit are required" }, { status: 400 });
    }

    // Officers are always created in the admin's own agency.
    const targetAgencyId = profile.agency_id;
    if (!targetAgencyId) {
      return NextResponse.json({ success: false, error: "Your account is not linked to an agency." }, { status: 409 });
    }

    const { data: newOfficer, error: insertError } = await admin
      .from("officers")
      .insert({
        agency_id: targetAgencyId,
        full_name: name.trim(),
        rank: rank || "Inspector",
        service_no: badge.trim().toUpperCase(),
        unit: unit.trim(),
        center_id: centerId || null,
        scheduled_at: new Date().toISOString(),
        status: "scheduled",
        created_by: user.id,
      })
      .select()
      .single();

    if (insertError) {
      console.error("Officer insert error:", insertError.message);
      const duplicate = insertError.code === "23505";
      return NextResponse.json(
        { success: false, error: duplicate ? "An officer with that service number already exists." : "Failed to add officer" },
        { status: duplicate ? 409 : 400 }
      );
    }

    await logAuditEvent({
      actorId: user.id,
      action: "OFFICER_INTAKE_CREATED",
      entity: "officers",
      entityId: newOfficer.id,
      metadata: { badge: newOfficer.service_no, name: newOfficer.full_name },
      ip: request.headers.get("x-forwarded-for")?.split(",")[0] || null,
    });

    return NextResponse.json({ success: true, officer: newOfficer });
  } catch (err: any) {
    console.error("Roster POST error:", err);
    return NextResponse.json({ success: false, error: "Internal server error" }, { status: 500 });
  }
}

/** Schedule a reassessment for a certified_fit or referred officer in the admin's agency. */
export async function PATCH(request: NextRequest) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    const admin = createAdminClient();
    const { data: profile } = await admin
      .from("profiles")
      .select("role, agency_id, active")
      .eq("id", user.id)
      .maybeSingle();
    if (!profile || profile.role !== "agency_admin" || !profile.active || !profile.agency_id) {
      return NextResponse.json({ success: false, error: "Forbidden" }, { status: 403 });
    }

    const { officerId, centerId, scheduledAt } = await request.json().catch(() => ({}));
    if (!officerId || !centerId || !scheduledAt) {
      return NextResponse.json(
        { success: false, error: "Officer, CBT center and date are required" },
        { status: 400 }
      );
    }
    const when = new Date(scheduledAt);
    if (isNaN(when.getTime())) {
      return NextResponse.json({ success: false, error: "Invalid date" }, { status: 400 });
    }
    if (when.getTime() < Date.now() - 5 * 60 * 1000) {
      return NextResponse.json({ success: false, error: "Reassessment date must be in the future" }, { status: 400 });
    }

    const { data: officer } = await admin
      .from("officers")
      .select("id, agency_id, status, center_id, scheduled_at, service_no")
      .eq("id", officerId)
      .maybeSingle();
    if (!officer || officer.agency_id !== profile.agency_id) {
      return NextResponse.json({ success: false, error: "Officer not found" }, { status: 404 });
    }
    if (officer.status !== "certified_fit" && officer.status !== "referred") {
      return NextResponse.json(
        { success: false, error: "Only certified-fit or referred officers can be scheduled for reassessment" },
        { status: 409 }
      );
    }

    const { data: center } = await admin.from("centers").select("id, name").eq("id", centerId).maybeSingle();
    if (!center) {
      return NextResponse.json({ success: false, error: "CBT center not found" }, { status: 404 });
    }

    const { data: updated, error } = await admin
      .from("officers")
      .update({
        status: "scheduled",
        center_id: center.id,
        scheduled_at: when.toISOString(),
        updated_at: new Date().toISOString(),
      })
      .eq("id", officer.id)
      .eq("status", officer.status) // guard against concurrent changes
      .select("id")
      .maybeSingle();
    if (error || !updated) {
      console.error("Reassessment update error:", error?.message);
      return NextResponse.json({ success: false, error: "Failed to schedule reassessment" }, { status: 500 });
    }

    await logAuditEvent({
      actorId: user.id,
      action: "OFFICER_REASSESSMENT_SCHEDULED",
      entity: "officers",
      entityId: officer.id,
      metadata: {
        badge: officer.service_no,
        previousStatus: officer.status,
        previousCenterId: officer.center_id,
        previousScheduledAt: officer.scheduled_at,
        centerId: center.id,
        centerName: center.name,
        scheduledAt: when.toISOString(),
      },
      ip: request.headers.get("x-forwarded-for")?.split(",")[0] || null,
    });

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("Roster PATCH error:", err);
    return NextResponse.json({ success: false, error: "Internal server error" }, { status: 500 });
  }
}
