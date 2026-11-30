import { NextRequest, NextResponse } from "next/server";
import { loadCertificate, normalizeCertNo, toPublic } from "@/lib/certificates";

/** Public lookup: status, dates, officer identity and reviewer only — never limitations or clinical detail. */
export async function GET(_request: NextRequest, { params }: { params: Promise<{ certId: string }> }) {
  try {
    const certNo = normalizeCertNo((await params).certId);
    const record = certNo ? await loadCertificate(certNo) : null;
    if (!record) {
      return NextResponse.json({ success: false, found: false, error: "Certificate record not found" }, { status: 404 });
    }
    return NextResponse.json({ success: true, found: true, certificate: toPublic(record.full) });
  } catch (error) {
    console.error("Certificate verify route error:", error);
    return NextResponse.json({ success: false, found: false, error: "Lookup error" }, { status: 500 });
  }
}
