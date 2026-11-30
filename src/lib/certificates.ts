import { createAdminClient } from "@/lib/supabase/admin";
import { formatDate, formatDateTimeWAT } from "@/lib/assessment";

export type CertificateStatus = "VALID" | "EXPIRED" | "SUPERSEDED" | "REFERRED";

/** Fields safe to show to anyone holding the document number (/verify). */
export interface PublicCertificate {
  certificateNumber: string;
  determination: "FIT" | "REFERRED";
  status: CertificateStatus;
  supersededBy: string | null;
  issueDate: string;
  dueDate: string;
  officerName: string | null;
  badgeNumber: string | null;
  agencyName: string | null;
  clinicianName: string | null;
  clinicianLicense: string | null;
}

/** Full document, only for psychiatrists and the officer's own agency admins. */
export interface FullCertificate extends PublicCertificate {
  assessedAt: string | null;
  centerName: string | null;
  itemCount: number;
  photoVerified: boolean;
  voiceVerified: boolean;
  rank: string | null;
  unit: string | null;
  limitations: string | null;
}

export function normalizeCertNo(raw: string): string | null {
  const id = decodeURIComponent(raw).trim().toUpperCase();
  return id && id.length <= 80 ? id : null;
}

/** Load a determination by number. Returns null when not found; throws on DB error. */
export async function loadCertificate(
  certNo: string
): Promise<{ full: FullCertificate; agencyId: string | null } | null> {
  const admin = createAdminClient();
  const { data: det, error } = await admin
    .from("determinations")
    .select(
      "id, session_id, officer_id, psychiatrist_id, outcome, limitations, issued_at, due_at, certificate_no, officers(full_name, rank, service_no, unit, agency_id, agencies(name))"
    )
    .eq("certificate_no", certNo)
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!det) return null;

  const [{ data: clinician }, { data: session }, { data: media }, { count: itemCount }, { data: newer }] =
    await Promise.all([
      det.psychiatrist_id
        ? admin.from("profiles").select("full_name, mdcn_number").eq("id", det.psychiatrist_id).maybeSingle()
        : Promise.resolve({ data: null }),
      admin
        .from("assessment_sessions")
        .select("submitted_at, workstations(label, centers(name, state))")
        .eq("id", det.session_id)
        .maybeSingle(),
      admin.from("media").select("kind").eq("session_id", det.session_id),
      admin.from("responses").select("id", { count: "exact", head: true }).eq("session_id", det.session_id),
      admin
        .from("determinations")
        .select("certificate_no")
        .eq("officer_id", det.officer_id)
        .gt("issued_at", det.issued_at)
        .order("issued_at", { ascending: false })
        .limit(1),
    ]);

  const officer = det.officers as any;
  const center = (session as any)?.workstations?.centers ?? null;
  const kinds = new Set((media || []).map((m) => m.kind));
  const supersededBy = newer?.[0]?.certificate_no ?? null;

  let status: CertificateStatus;
  if (supersededBy) status = "SUPERSEDED";
  else if (det.outcome === "referred") status = "REFERRED";
  else status = new Date(det.due_at) < new Date() ? "EXPIRED" : "VALID";

  return {
    agencyId: officer?.agency_id ?? null,
    full: {
      certificateNumber: det.certificate_no,
      determination: det.outcome === "fit" ? "FIT" : "REFERRED",
      status,
      supersededBy,
      issueDate: formatDate(det.issued_at),
      dueDate: formatDate(det.due_at),
      officerName: officer?.full_name ?? null,
      badgeNumber: officer?.service_no ?? null,
      agencyName: officer?.agencies?.name ?? null,
      clinicianName: clinician?.full_name ?? null,
      clinicianLicense: clinician?.mdcn_number ?? null,
      assessedAt: session?.submitted_at ? formatDateTimeWAT(session.submitted_at) : null,
      centerName: center ? `${center.name}${center.state ? `, ${center.state}` : ""}` : null,
      itemCount: itemCount ?? 0,
      photoVerified: kinds.has("photo"),
      voiceVerified: kinds.has("voice"),
      rank: officer?.rank ?? null,
      unit: officer?.unit ?? null,
      limitations: det.limitations ?? null,
    },
  };
}

/** Explicit allow-list: nothing else ever leaves the public endpoint. */
export function toPublic(c: FullCertificate): PublicCertificate {
  return {
    certificateNumber: c.certificateNumber,
    determination: c.determination,
    status: c.status,
    supersededBy: c.supersededBy,
    issueDate: c.issueDate,
    dueDate: c.dueDate,
    officerName: c.officerName,
    badgeNumber: c.badgeNumber,
    agencyName: c.agencyName,
    clinicianName: c.clinicianName,
    clinicianLicense: c.clinicianLicense,
  };
}
