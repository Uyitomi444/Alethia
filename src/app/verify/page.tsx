"use client";

import Link from "next/link";
import Image from "next/image";
import React, { Suspense, useCallback, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import type { PublicCertificate as CertificateData } from "@/lib/certificates";

const STATUS_VIEW: Record<CertificateData["status"], { accent: string; icon: string; title: string; sub: string }> = {
  VALID: {
    accent: "#1B7339",
    icon: "✓",
    title: "Fit for duty — valid",
    sub: "A psychiatrist determined this officer fit for duty, and the determination is within its validity period.",
  },
  EXPIRED: {
    accent: "#b8791f",
    icon: "!",
    title: "Expired",
    sub: "This fitness determination has passed its validity date and must not be relied on.",
  },
  SUPERSEDED: {
    accent: "#8a5e12",
    icon: "↻",
    title: "Superseded",
    sub: "A later determination exists for this officer. Rely on the newer record instead.",
  },
  REFERRED: {
    accent: "#b83a2f",
    icon: "✕",
    title: "Referral — not a fitness certificate",
    sub: "The reviewing psychiatrist referred this officer for further clinical review. This record does not certify fitness for duty.",
  },
};

function Row({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="bg-white p-4">
      <div className="text-[11px] tracking-[0.08em] text-[#8a908c] uppercase">{label}</div>
      <div className="font-heading font-semibold text-[15px] text-[#121814] mt-1 break-words">{value ?? "—"}</div>
    </div>
  );
}

function VerifyContent() {
  const searchParams = useSearchParams();
  const initialCode = searchParams.get("code") ?? "";
  const [licenseCode, setLicenseCode] = useState(initialCode);
  const [isLoading, setIsLoading] = useState(false);
  const [cert, setCert] = useState<CertificateData | null>(null);
  const [lookupError, setLookupError] = useState("");

  const lookup = useCallback(async (raw: string) => {
    const code = raw.trim().toUpperCase();
    if (!code) return;
    setIsLoading(true);
    setLookupError("");
    try {
      const res = await fetch(`/api/verify/${encodeURIComponent(code)}`);
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.success && data.certificate) {
        setCert(data.certificate);
      } else {
        setCert(null);
        setLookupError(
          res.status === 404 ? `No record with number ${code} exists in Alethia.` : data.error || "Lookup failed."
        );
      }
    } catch {
      setLookupError("Unable to reach the verification service. Please try again.");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!initialCode) return;
    const t = setTimeout(() => lookup(initialCode), 0);
    return () => clearTimeout(t);
  }, [initialCode, lookup]);

  const view = cert ? STATUS_VIEW[cert.status] : null;

  return (
    <div className="min-h-screen bg-[#F8F9FA] text-[#121814] flex flex-col font-sans">
      <header className="bg-[#0d1210] text-[#F8F9FA] border-b-2 border-[#1B7339]">
        <div className="max-w-[760px] mx-auto px-6 py-4 flex items-center justify-between gap-4">
          <Link href="/" className="flex items-center gap-3">
            <Image src="/ALETHIA.png" alt="Alethia Logo" width={32} height={32} className="h-8 w-auto object-contain shrink-0 rounded-[2px]" />
            <div className="leading-snug">
              <div className="font-heading font-bold text-[16px] tracking-[0.14em] text-white">ALETHIA</div>
              <div className="text-[10px] tracking-[0.08em] text-[#8a908c]">DETERMINATION LOOKUP</div>
            </div>
          </Link>
        </div>
      </header>

      <main className="flex-1 max-w-[760px] w-full mx-auto px-6 py-10 lg:py-14 space-y-6">
        {!cert ? (
          <div className="bg-white border border-[#e2e5e3] rounded-[4px] p-8 sm:p-10 shadow-sm max-w-lg mx-auto">
            <div className="text-[11px] font-semibold tracking-[0.14em] text-[#1B7339] uppercase font-heading">
              Public lookup
            </div>
            <h1 className="font-heading font-bold text-2xl sm:text-3xl text-[#121814] mt-2 mb-3">Check a determination</h1>
            <p className="text-[14px] text-[#6a716c] mb-6 leading-relaxed">
              Enter the document number printed on an Alethia certificate or referral to see its current status.
            </p>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                lookup(licenseCode);
              }}
              className="space-y-4"
            >
              {lookupError && (
                <div role="alert" className="p-3 bg-[#b83a2f14] border border-[#b83a2f55] rounded-[2px] text-[13px] text-[#b83a2f] font-medium">
                  {lookupError}
                </div>
              )}
              <div>
                <label htmlFor="code" className="block text-[12px] font-semibold text-[#121814] mb-1.5">
                  DOCUMENT NUMBER *
                </label>
                <input
                  id="code"
                  type="text"
                  required
                  placeholder="e.g. ALT-2026-XXXX-000-1A2B3C4D"
                  value={licenseCode}
                  onChange={(e) => setLicenseCode(e.target.value)}
                  className="w-full text-[15px] font-heading font-semibold px-4 py-3 bg-[#F8F9FA] border border-[#c9cdca] rounded-[2px] focus:outline-none focus:border-[#1B7339] uppercase tracking-wider text-[#121814]"
                />
              </div>
              <button
                type="submit"
                disabled={isLoading}
                className="w-full py-3.5 bg-[#1B7339] hover:bg-[#12562b] text-white font-semibold text-[15px] rounded-[2px] transition-colors cursor-pointer disabled:opacity-50"
              >
                {isLoading ? "Checking…" : "Check status →"}
              </button>
            </form>
          </div>
        ) : (
          view && (
            <>
              <div className="flex">
                <button
                  onClick={() => {
                    setCert(null);
                    setLicenseCode("");
                  }}
                  className="ml-auto text-[12px] text-[#1B7339] hover:underline font-semibold cursor-pointer"
                >
                  &larr; Check another number
                </button>
              </div>

              <div className="bg-white border border-[#e2e5e3] rounded-[4px] overflow-hidden shadow-sm" style={{ borderTop: `4px solid ${view.accent}` }}>
                <div className="p-8 border-b border-[#e2e5e3] flex items-center gap-5">
                  <div
                    className="w-[60px] h-[60px] rounded-full flex items-center justify-center shrink-0 text-2xl font-bold"
                    style={{ border: `2px solid ${view.accent}`, color: view.accent }}
                  >
                    {view.icon}
                  </div>
                  <div>
                    <h2 className="font-heading font-bold text-2xl leading-tight" style={{ color: view.accent }}>
                      {view.title}
                    </h2>
                    <p className="text-[13.5px] text-[#4a514c] mt-1.5 leading-snug">{view.sub}</p>
                    {cert.status === "SUPERSEDED" && cert.supersededBy && (
                      <button
                        onClick={() => {
                          setLicenseCode(cert.supersededBy!);
                          lookup(cert.supersededBy!);
                        }}
                        className="mt-2 text-[13px] font-semibold text-[#1B7339] underline cursor-pointer"
                      >
                        View newer record {cert.supersededBy} &rarr;
                      </button>
                    )}
                  </div>
                </div>

                <div className="p-6 sm:p-8">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-[1px] bg-[#e2e5e3] border border-[#e2e5e3] rounded-[3px] overflow-hidden">
                    <Row label="Document number" value={cert.certificateNumber} />
                    <Row label="Officer" value={`${cert.officerName ?? "—"} (${cert.badgeNumber ?? "—"})`} />
                    <Row label="Agency" value={cert.agencyName} />
                    <Row label="Determination date" value={cert.issueDate} />
                    <Row label={cert.determination === "REFERRED" ? "Review by" : "Valid until"} value={cert.dueDate} />
                    <Row
                      label="Reviewing psychiatrist"
                      value={
                        cert.clinicianName
                          ? `${cert.clinicianName}${cert.clinicianLicense ? ` · MDCN ${cert.clinicianLicense}` : ""}`
                          : null
                      }
                    />
                  </div>

                  <div className="mt-6 pt-5 border-t border-[#e2e5e3] flex flex-wrap items-center justify-between gap-3">
                    <div className="text-[12px] text-[#6a716c]">Printable version of this record:</div>
                    <Link
                      href={`/certificates/${encodeURIComponent(cert.certificateNumber)}`}
                      className="inline-flex items-center gap-2 bg-[#121814] hover:bg-black text-white px-5 py-2.5 rounded-[2px] font-heading font-semibold text-[13px]"
                    >
                      View &amp; print {cert.determination === "REFERRED" ? "referral" : "certificate"} &rarr;
                    </Link>
                  </div>
                </div>
              </div>

              <div className="flex gap-3 p-4 border border-dashed border-[#c9cdca] rounded-[3px] bg-white/80 text-[12.5px] leading-relaxed text-[#6a716c]">
                <span className="text-[#1B7339] text-lg leading-none shrink-0">&bull;</span>
                <p className="m-0">
                  This lookup shows the status of a determination only.{" "}
                  <strong className="text-[#4a514c]">Questionnaire answers and clinical notes are never shown here.</strong>
                </p>
              </div>
            </>
          )
        )}
      </main>
    </div>
  );
}

export default function VerifyCertificatePage() {
  return (
    <Suspense fallback={null}>
      <VerifyContent />
    </Suspense>
  );
}
