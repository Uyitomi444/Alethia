import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import crypto from "crypto";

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
      .select("role, center_id")
      .eq("id", user.id)
      .single();

    if (!profile || profile.role !== "proctor") {
      return NextResponse.json({ success: false, error: "Forbidden: Proctor access required" }, { status: 403 });
    }

    const { workstationId } = await request.json();
    if (!workstationId) {
      return NextResponse.json({ success: false, error: "Workstation ID is required" }, { status: 400 });
    }

    // Verify workstation belongs to proctor's center
    const { data: workstation, error: wsErr } = await admin
      .from("workstations")
      .select("id, label, center_id, centers(name)")
      .eq("id", workstationId)
      .single();

    if (wsErr || !workstation) {
      return NextResponse.json({ success: false, error: "Workstation not found" }, { status: 404 });
    }

    if (profile.center_id && workstation.center_id !== profile.center_id) {
      return NextResponse.json({ success: false, error: "Workstation does not belong to your center" }, { status: 403 });
    }

    // Generate random 32-byte token
    const token = crypto.randomBytes(32).toString("hex");
    const tokenHash = crypto.createHash("sha256").update(token).digest("hex");

    // Store SHA-256 hash in workstations.station_token_hash
    const { error: updateErr } = await admin
      .from("workstations")
      .update({
        station_token_hash: tokenHash,
        updated_at: new Date().toISOString(),
      })
      .eq("id", workstationId);

    if (updateErr) {
      return NextResponse.json({ success: false, error: "Failed to register workstation" }, { status: 500 });
    }

    // Set httpOnly, Secure, SameSite=Strict cookie for 180 days
    const response = NextResponse.json({
      success: true,
      message: `Workstation ${workstation.label} registered successfully`,
      workstation: {
        id: workstation.id,
        label: workstation.label,
        centerName: (workstation.centers as any)?.name || null,
      },
    });

    response.cookies.set("workstation_token", token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
      maxAge: 180 * 24 * 60 * 60, // 180 days
      path: "/",
    });

    return response;
  } catch (err: any) {
    console.error("Register workstation error:", err);
    return NextResponse.json({ success: false, error: "Internal server error" }, { status: 500 });
  }
}
