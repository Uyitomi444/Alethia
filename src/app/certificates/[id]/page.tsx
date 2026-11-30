"use client";

import React, { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import OfficialCertificate, { CertificateData } from "@/components/certificate/OfficialCertificate";

export default function CertificateViewPage() {
  const params = useParams();
  const router = useRouter();
  const certId = params?.id as string;

  const [loading, setLoading] = useState(true);
  const [certData, setCertData] = useState<CertificateData | null>(null);
  const [origin, setOrigin] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadCertificate() {
      if (!certId) return;
      setOrigin(window.location.origin);
      try {
        const res = await fetch(`/api/certificates/${encodeURIComponent(certId)}`, { cache: "no-store" });
        if (res.status === 401 || res.status === 403) {
          // Not a psychiatrist or this officer's agency admin: public status page only.
          router.replace(`/verify?code=${encodeURIComponent(certId)}`);
          return;
        }
        const json = await res.json().catch(() => ({}));
        if (res.ok && json.success && json.certificate) {
          setCertData(json.certificate as CertificateData);
        } else if (res.status !== 404) {
          setError(json.error || "Failed to load the record.");
        }
      } catch {
        setError("Failed to load the record. Check your connection and try again.");
      } finally {
        setLoading(false);
      }
    }

    loadCertificate();
  }, [certId, router]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0d1210] flex items-center justify-center text-white">
        <div className="flex items-center gap-3 text-[14px] font-heading font-semibold text-[#5fd18a]">
          <span className="w-2.5 h-2.5 rounded-full bg-[#5fd18a] animate-ping" />
          Loading record…
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0d1210] p-4 sm:p-10 flex flex-col items-center justify-center print:bg-white print:p-0">
      <div className="w-full max-w-[960px] mb-4 flex items-center justify-between text-white text-[13px] print:hidden">
        <Link href="/verify" className="text-[#8a908c] hover:text-white flex items-center gap-1 font-semibold">
          &larr; Back to verification
        </Link>
      </div>

      {error ? (
        <div role="alert" className="p-8 bg-[#121814] text-white rounded-[4px] border border-[#b83a2f66] max-w-md text-center">
          <div className="text-xl font-heading font-bold text-[#b83a2f]">Record unavailable</div>
          <p className="text-[13px] text-[#8a908c] mt-2">{error}</p>
        </div>
      ) : certData ? (
        <OfficialCertificate data={certData} origin={origin} />
      ) : (
        <div className="p-8 bg-[#121814] text-white rounded-[4px] border border-[#ffffff1a] max-w-md text-center">
          <div className="text-xl font-heading font-bold text-[#b83a2f]">No record found</div>
          <p className="text-[13px] text-[#8a908c] mt-2">
            No determination with number &quot;{certId}&quot; exists in Alethia.
          </p>
          <button
            onClick={() => router.push("/verify")}
            className="mt-4 bg-[#1B7339] text-white px-4 py-2 text-[13px] font-semibold rounded-[2px]"
          >
            Search another number
          </button>
        </div>
      )}
    </div>
  );
}
