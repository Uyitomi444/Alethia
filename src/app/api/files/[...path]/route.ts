import { NextResponse } from "next/server";
import { handle, bad } from "@/lib/api";
import { read, readFile } from "@/lib/data/store";
import { requireRole } from "@/lib/auth";

const TYPES: Record<string, string> = { jpg: "image/jpeg", webm: "audio/webm", wav: "audio/wav", pdf: "application/pdf" };

/**
 * Serves files in data/uploads to logged-in staff only.
 * Photos and voice: psychiatrists. Certificates: psychiatrists and the officer's own agency.
 */
export const GET = handle(async (req, { params }: { params: Promise<{ path: string[] }> }) => {
  const rel = (await params).path.join("/");
  const folder = rel.split("/")[0];
  const auth = await requireRole(req, "psychiatrist", "agency");
  if ("error" in auth) return auth.error;

  if (auth.user.role === "agency") {
    if (folder !== "certificates") return bad("Not allowed.", 403);
    const db = await read();
    const no = rel.slice("certificates/".length).replace(/\.pdf$/, "");
    const det = db.determinations.find((d) => d.certificateNumber === no);
    const a = det && db.assessments.find((x) => x.id === det.assessmentId);
    const o = a && db.officers.find((x) => x.id === a.officerId);
    if (!o || o.agencyId !== auth.user.agencyId) return bad("Not allowed.", 403);
  }

  const bytes = await readFile(rel);
  if (!bytes) return bad("File not found.", 404);
  const ext = rel.split(".").pop() ?? "";
  return new NextResponse(new Uint8Array(bytes), {
    headers: {
      "Content-Type": TYPES[ext] ?? "application/octet-stream",
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
});
