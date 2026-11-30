import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ success: false, error: "Unauthenticated" }, { status: 401 });
    }

    const { sessionId, kind } = await request.json();

    if (!sessionId || !kind) {
      return NextResponse.json({ success: false, error: "Missing sessionId or kind" }, { status: 400 });
    }

    const admin = createAdminClient();

    // Verify user is a psychiatrist
    const { data: profile } = await admin
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .single();

    if (profile?.role !== "psychiatrist") {
      return NextResponse.json({ success: false, error: "Forbidden: Psychiatrist access only" }, { status: 403 });
    }

    // Look up media record
    const { data: mediaRecord, error: mediaErr } = await admin
      .from("media")
      .select("storage_path")
      .eq("session_id", sessionId)
      .eq("kind", kind)
      .single();

    if (mediaErr || !mediaRecord) {
      return NextResponse.json({ success: false, error: "Media file not found for session" }, { status: 404 });
    }

    // Generate signed URL with 300 seconds (5 min) expiry per specification
    const { data: signedData, error: signErr } = await admin.storage
      .from("assessment-media")
      .createSignedUrl(mediaRecord.storage_path, 300);

    if (signErr || !signedData?.signedUrl) {
      return NextResponse.json({ success: false, error: "Failed to generate signed URL" }, { status: 500 });
    }

    return NextResponse.json({
      success: true,
      signedUrl: signedData.signedUrl,
      expiresInSeconds: 300,
    });
  } catch (err: any) {
    console.error("Signed URL generation error:", err);
    return NextResponse.json({ success: false, error: "Internal server error" }, { status: 500 });
  }
}
