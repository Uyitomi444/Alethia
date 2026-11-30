"use client";

import React from "react";
import Link from "next/link";

import type { FullCertificate } from "@/lib/certificates";

/** Every field here comes from the determination record (see /api/certificates/[certId]). */
export type CertificateData = FullCertificate;

interface OfficialCertificateProps {
  data: CertificateData;
  /** Site origin used for the verification link, e.g. https://alethia.example */
  origin: string;
}

const STATUS_STYLE: Record<CertificateData["status"], { label: string; color: string }> = {
  VALID: { label: "VALID", color: "#1B7339" },
  EXPIRED: { label: "EXPIRED", color: "#b8791f" },
  SUPERSEDED: { label: "SUPERSEDED BY A LATER DETERMINATION", color: "#8a5e12" },
  REFERRED: { label: "REFERRED — NOT A FITNESS CERTIFICATE", color: "#b83a2f" },
};

function Field({ label, value, mono }: { label: string; value: React.ReactNode; mono?: boolean }) {
  return (
    <div className="bg-[#F8F9FA] p-3">
      <div className="text-[10px] tracking-[0.08em] text-[#8a908c] uppercase font-heading font-semibold">{label}</div>
      <div className={`font-heading font-semibold text-[13.5px] text-[#121814] mt-1 ${mono ? "font-mono" : ""}`}>
        {value ?? "—"}
      </div>
    </div>
  );
}

export default function OfficialCertificate({ data, origin }: OfficialCertificateProps) {
  const isReferral = data.determination === "REFERRED";
  const status = STATUS_STYLE[data.status];
  const verifyUrl = `${origin}/verify?code=${encodeURIComponent(data.certificateNumber)}`;
  const accent = isReferral ? "#b83a2f" : "#1B7339";

  const reviewer = data.clinicianName
    ? `${data.clinicianName}${data.clinicianLicense ? `, MDCN ${data.clinicianLicense}` : ""}`
    : "the reviewing psychiatrist";

  // Describe only what the record shows was done.
  const verificationParts = [
    data.photoVerified ? "identity photo" : null,
    data.voiceVerified ? "voice" : null,
  ].filter(Boolean);
  const whatHappened = (
    <>
      a proctored {data.itemCount > 0 ? `${data.itemCount}-item ` : ""}questionnaire
      {verificationParts.length > 0 && <> with {verificationParts.join(" and ")} verification</>}
      {data.centerName && (
        <>
          {" "}
          at <strong>{data.centerName}</strong>
        </>
      )}
      {data.assessedAt && <> on {data.assessedAt}</>}
    </>
  );

  return (
    <div className="w-full flex flex-col items-center">
      {/* Actions (hidden on print) */}
      <div className="w-full max-w-[960px] flex items-center justify-between gap-4 p-4 bg-[#121814] text-white rounded-t-[4px] border-b border-[#ffffff14] print:hidden">
        <div className="text-[12px] tracking-[0.06em] font-heading font-semibold text-[#c5c9c6]">
          {isReferral ? "Referral" : "Certificate"} · {data.certificateNumber}
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={() => window.print()}
            className="bg-[#1B7339] hover:bg-[#12562b] text-white px-4 py-2 text-[13px] font-semibold rounded-[2px] transition-colors cursor-pointer"
          >
            Print / Save PDF
          </button>
          <Link
            href={`/verify?code=${encodeURIComponent(data.certificateNumber)}`}
            className="bg-[#ffffff14] hover:bg-[#ffffff26] text-white px-3.5 py-2 text-[13px] font-semibold rounded-[2px] transition-colors"
          >
            Check status &rarr;
          </Link>
        </div>
      </div>

      {/* Document */}
      <div
        id="official-certificate-canvas"
        className="w-full max-w-[960px] bg-white text-[#121814] p-10 sm:p-14 relative border-8 border-[#121814] font-sans print:border-4 print:m-0 print:p-8 print:w-full"
      >
        {/* Header */}
        <div className="flex items-start justify-between border-b-2 border-[#121814] pb-6 mb-8 gap-4">
          <div>
            <div className="text-[11px] tracking-[0.16em] font-heading font-bold uppercase text-[#1B7339]">
              Alethia · Chorus Technology Limited
            </div>
            <h1 className="font-heading font-extrabold text-[22px] uppercase text-[#121814] leading-tight mt-1">
              Psychiatric Fitness-for-Duty Determination
            </h1>
          </div>
          <div className="text-right shrink-0">
            <div className="text-[9.5px] tracking-[0.14em] text-[#8a908c] font-heading uppercase font-semibold">
              Document No.
            </div>
            <div className="font-heading font-bold text-[15px] tracking-[0.04em] text-[#121814] mt-0.5">
              {data.certificateNumber}
            </div>
          </div>
        </div>

        <div className="space-y-6">
          {/* Title + status */}
          <div className="border-l-4 pl-4" style={{ borderLeftColor: accent }}>
            <div className="font-heading font-extrabold text-[26px] uppercase" style={{ color: accent }}>
              {isReferral ? "Referral for Clinical Review" : "Fit for Duty"}
            </div>
            <div className="mt-1 text-[12px] font-heading font-bold tracking-[0.06em]" style={{ color: status.color }}>
              Status: {status.label}
              {data.status === "SUPERSEDED" && data.supersededBy && <> ({data.supersededBy})</>}
            </div>
          </div>

          {/* What happened */}
          <p className="text-[13.5px] leading-relaxed text-[#2a302c]">
            {isReferral ? (
              <>
                The officer named below completed {whatHappened}. On review, the officer was referred for further
                clinical review by {reviewer}. <strong>This document is not a certificate of fitness for duty.</strong>
              </>
            ) : (
              <>
                This is to certify that the officer named below completed {whatHappened}, and was reviewed by {reviewer},
                who determined the officer <strong>fit for duty</strong>.
              </>
            )}
          </p>

          {/* Officer */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-[1px] bg-[#e2e5e3] border border-[#e2e5e3] rounded-[2px] overflow-hidden text-[12px]">
            <Field label="Officer" value={data.officerName} />
            <Field label="Service / badge no." value={data.badgeNumber} mono />
            <Field label="Rank · unit" value={[data.rank, data.unit].filter(Boolean).join(" · ") || null} />
            <Field label="Agency" value={data.agencyName} />
          </div>

          {/* Limitations / reason */}
          <div className="p-4 border border-[#e2e5e3] rounded-[2px] text-[13px] leading-relaxed">
            <div className="text-[10px] tracking-[0.08em] text-[#8a908c] uppercase font-heading font-semibold mb-1">
              {isReferral ? "Referral reason" : "Duty limitations"}
            </div>
            {data.limitations ?? (isReferral ? "Not recorded." : "No restrictions recorded by the reviewing psychiatrist.")}
          </div>

          {/* Dates & reviewer */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-[1px] bg-[#e2e5e3] border border-[#e2e5e3] rounded-[2px] overflow-hidden text-[12px]">
            <Field label="Determination date" value={data.issueDate} />
            <Field label={isReferral ? "Review by" : "Valid until"} value={data.dueDate} />
            <Field label="Reviewing psychiatrist" value={data.clinicianName} />
            <Field label="MDCN no." value={data.clinicianLicense} mono />
          </div>
          {!isReferral && (
            <div className="text-[12px] text-[#4a514c]">
              Valid from {data.issueDate} until {data.dueDate}, unless superseded by a later determination.
            </div>
          )}

          {/* Verification */}
          <div className="pt-5 border-t-2 border-[#121814] text-[12px] text-[#4a514c]">
            Verify at <span className="font-mono text-[#121814] break-all">{verifyUrl}</span>
            <div className="text-[11px] text-[#8a908c] mt-1">
              This document is genuine only if that page shows a matching record with the current status.
            </div>
          </div>
        </div>

        <div className="mt-8 pt-4 text-[11px] text-[#8a908c]">Issued through Alethia by Chorus Technology Limited.</div>
      </div>
    </div>
  );
}
