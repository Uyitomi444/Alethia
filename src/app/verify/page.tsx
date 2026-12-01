"use client";

import Link from "next/link";
import Image from "next/image";
import { Suspense, useCallback, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { api, inputCls } from "@/components/ui";

type Cert = { certificateNumber: string; status: string; officerName: string; agency: string | null; signedOn: string; validUntil: string };

export default function VerifyPage() {
  return (
    <Suspense fallback={null}>
      <Verify />
    </Suspense>
  );
}

function Verify() {
  const initial = useSearchParams().get("code") ?? "";
  const [code, setCode] = useState(initial);
  const [cert, setCert] = useState<Cert | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const check = useCallback(async (raw: string) => {
    const c = raw.trim().toUpperCase();
    if (!c) return setError("Enter a certificate number.");
    setBusy(true);
    setError("");
    try {
      setCert(await api<Cert>(`/api/verify/${encodeURIComponent(c)}`));
    } catch (e) {
      setCert(null);
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }, []);

  useEffect(() => {
    if (!initial) return;
    const t = setTimeout(() => check(initial), 0);
    return () => clearTimeout(t);
  }, [initial, check]);

  const good = cert?.status === "Valid";
  return (
    <div className="relative min-h-screen bg-[#F4F6F5] flex flex-col items-center px-4 pt-20 pb-10">
      <Link href="/" className="absolute top-4 left-4 text-[15px] font-semibold text-[#1B7339] bg-white border border-[#c9cdca] rounded-[6px] px-3 py-2 hover:border-[#1B7339]">
        ← Back to homepage
      </Link>
      <Link href="/" className="flex items-center gap-2.5 mb-6">
        <Image src="/ALETHIA.png" alt="" width={36} height={36} className="rounded-[4px]" />
        <span className="font-heading font-bold text-[20px] tracking-[0.14em]">ALETHIA</span>
      </Link>
      <div className="w-full max-w-[440px] bg-white border border-[#e2e5e3] rounded-[10px] p-6 space-y-4">
        <h1 className="font-heading font-bold text-[24px]">Check a certificate</h1>
        <form
          className="space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            check(code);
          }}
        >
          <input aria-label="Certificate number" className={inputCls + " uppercase font-mono"} placeholder="ALT-2026-XXXX" value={code} onChange={(e) => setCode(e.target.value)} />
          <button type="submit" disabled={busy} className="w-full py-3.5 bg-[#1B7339] hover:bg-[#12562b] text-white text-[17px] font-semibold rounded-[6px] cursor-pointer disabled:opacity-50">
            {busy ? "Checking…" : "Check"}
          </button>
        </form>
        {error && (
          <div role="alert" className="p-3 bg-[#b83a2f10] border border-[#b83a2f55] rounded-[6px] text-[15px] text-[#b83a2f]">
            {error}
          </div>
        )}
        {cert && (
          <div className={`p-4 rounded-[8px] border-2 ${good ? "border-[#1B7339] bg-[#1B73390d]" : "border-[#b8791f] bg-[#b8791f0d]"}`}>
            <div className={`font-heading font-bold text-[22px] ${good ? "text-[#1B7339]" : "text-[#8a5e12]"}`}>{cert.status}</div>
            <dl className="mt-2 text-[15px] space-y-1">
              <div><dt className="inline text-[#6a716c]">Officer: </dt><dd className="inline font-semibold">{cert.officerName}</dd></div>
              <div><dt className="inline text-[#6a716c]">Agency: </dt><dd className="inline">{cert.agency}</dd></div>
              <div><dt className="inline text-[#6a716c]">Signed: </dt><dd className="inline">{cert.signedOn}</dd></div>
              <div><dt className="inline text-[#6a716c]">Valid until: </dt><dd className="inline">{cert.validUntil}</dd></div>
            </dl>
          </div>
        )}
        <p className="text-[13px] text-[#6a716c]">This shows status only. Answers stay private.</p>
      </div>
    </div>
  );
}
