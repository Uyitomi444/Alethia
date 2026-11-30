import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getStationSession } from "@/lib/officerStation";

// Base MIME type (codec parameters stripped) -> kind + extension
// Must match the assessment-media bucket's allowed_mime_types (migration 0007).
const ALLOWED_TYPES: Record<string, { kind: "photo" | "voice"; ext: string }> = {
  "image/jpeg": { kind: "photo", ext: "jpg" },
  "audio/webm": { kind: "voice", ext: "webm" },
};

const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10 MB — same as the bucket limit
const MIN_FILE_SIZE = 1024; // reject empty/placeholder captures

export async function POST(request: NextRequest) {
  try {
    const session = await getStationSession(request);
    if (!session) {
      return NextResponse.json({ success: false, error: "Invalid or expired session token" }, { status: 401 });
    }

    const formData = await request.formData();
    const kind = formData.get("kind");
    const file = formData.get("file");
    if ((kind !== "photo" && kind !== "voice") || !(file instanceof File)) {
      return NextResponse.json({ success: false, error: "Missing required fields (kind, file)" }, { status: 400 });
    }

    const baseType = file.type.split(";")[0].trim().toLowerCase();
    const typeInfo = ALLOWED_TYPES[baseType];
    if (!typeInfo || typeInfo.kind !== kind) {
      return NextResponse.json({ success: false, error: `Unsupported ${kind} format (${file.type || "unknown"}).` }, { status: 400 });
    }
    if (file.size > MAX_FILE_SIZE) {
      return NextResponse.json({ success: false, error: "File too large. Maximum size is 10 MB." }, { status: 400 });
    }
    if (file.size < MIN_FILE_SIZE) {
      return NextResponse.json({ success: false, error: `The ${kind} capture was empty. Please try again.` }, { status: 400 });
    }

    const admin = createAdminClient();
    const storagePath = `${session.id}/${typeInfo.kind}.${typeInfo.ext}`;
    const { error: uploadErr } = await admin.storage
      .from("assessment-media")
      .upload(storagePath, Buffer.from(await file.arrayBuffer()), { contentType: baseType, upsert: true });
    if (uploadErr) {
      console.error("Storage upload error:", uploadErr.message);
      return NextResponse.json({ success: false, error: "Failed to upload file to storage" }, { status: 500 });
    }

    // Exactly one media row per (session, kind): replace any earlier capture.
    const { error: delErr } = await admin.from("media").delete().eq("session_id", session.id).eq("kind", typeInfo.kind);
    const { data: row, error: insErr } = delErr
      ? { data: null, error: delErr }
      : await admin
          .from("media")
          .insert({ session_id: session.id, kind: typeInfo.kind, storage_path: storagePath })
          .select("id")
          .single();
    if (insErr || !row) {
      console.error("Media row write error:", insErr?.message);
      return NextResponse.json({ success: false, error: "Failed to record uploaded media" }, { status: 500 });
    }

    await admin.from("assessment_sessions").update({ last_activity_at: new Date().toISOString() }).eq("id", session.id);

    return NextResponse.json({ success: true, mediaId: row.id, kind: typeInfo.kind, storagePath });
  } catch (err) {
    console.error("Upload media error:", err);
    return NextResponse.json({ success: false, error: "Internal server error" }, { status: 500 });
  }
}
