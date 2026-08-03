"use client";

import Link from "next/link";
import Image from "next/image";
import React, { useState } from "react";

type CertStatus = "VALID" | "EXPIRED" | "REVOKED";

const STATUS_DATA = {
  VALID: {
    accent: "#1B7339",
    icon: "✓",
    title: "VALID CERTIFICATE",
    sub: "This fitness-for-duty certificate is active and cryptographically verified.",
    dutyText:
      "Cleared for full active duty, including authorized firearm issuance. No restrictions on record.",
    dutyKind: "ok",
    bannerBg: "#1B733908",
    iconBg: "#1B733915",
    dutyBorder: "#1B733955",
    dutyBg: "#1B733910",
    dutyLabelColor: "#1B7339",
  },
  EXPIRED: {
    accent: "#b8791f",
    icon: "!",
    title: "EXPIRED",
    sub: "This certificate has passed its expiration date and is no longer valid for duty verification.",
    dutyText:
      "Authorized for administrative duty only. Restricted from active firearm issuance pending recertification.",
    dutyKind: "warn",
    bannerBg: "#b8791f0a",
    iconBg: "#b8791f15",
    dutyBorder: "#b8791f55",
    dutyBg: "#b8791f12",
    dutyLabelColor: "#8a5e12",
  },
  REVOKED: {
    accent: "#b83a2f",
    icon: "✕",
    title: "REVOKED / SUPERSEDED",
    sub: "This certificate has been superseded by an appeal or re-evaluation and must not be relied upon.",
    dutyText:
      "No active authorization. Superseded by a newer determination — verify the current certificate serial with the issuing agency.",
    dutyKind: "danger",
    bannerBg: "#b83a2f0a",
    iconBg: "#b83a2f15",
    dutyBorder: "#b83a2f55",
    dutyBg: "#b83a2f12",
    dutyLabelColor: "#8f2c22",
  },
};

export default function VerifyCertificatePage() {
  const [licenseCode, setLicenseCode] = useState("");
  const [isSearching, setIsSearching] = useState(true);
  const [activeCode, setActiveCode] = useState("ALT-CRT-2026-0X4F19-NG");
  const [status, setStatus] = useState<CertStatus>("VALID");

  const handleVerify = (e: React.FormEvent) => {
    e.preventDefault();
    if (!licenseCode.trim()) return;
    setActiveCode(licenseCode.trim().toUpperCase());
    setIsSearching(false);
  };

  const currentData = STATUS_DATA[status];

  return (
    <div className="min-h-screen bg-[#F8F9FA] text-[#121814] flex flex-col font-sans selection:bg-[#1B7339] selection:text-white">
      {/* HEADER */}
      <header className="bg-[#0d1210] text-[#F8F9FA] border-b-2 border-[#1B7339]">
        <div className="max-w-[760px] mx-auto px-6 py-4 flex items-center justify-between gap-4">
          <Link href="/" className="flex items-center gap-3 group">
            <Image
              src="/ALETHIA.png"
              alt="Alethia Logo"
              width={32}
              height={32}
              className="h-8 w-auto object-contain shrink-0 rounded-[2px]"
            />
            <div className="leading-snug">
              <div className="font-heading font-bold text-[16px] tracking-[0.14em] text-white">
                ALETHIA
              </div>
              <div className="text-[10px] tracking-[0.08em] text-[#8a908c]">
                CERTIFICATE VERIFICATION
              </div>
            </div>
          </Link>

          <div className="flex items-center gap-2 text-[10.5px] tracking-[0.1em] text-[#5fd18a] border border-[#1B733955] bg-[#1B73391a] px-3 py-1.5 rounded-[2px]">
            <span className="w-1.5 h-1.5 rounded-full bg-[#5fd18a]" />
            SECURE WATERMARK VERIFIED
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-[760px] w-full mx-auto px-6 py-10 lg:py-14">
        {/* INPUT STAGE: ENTER LICENSE CODE */}
        {isSearching ? (
          <div className="bg-white border border-[#e2e5e3] rounded-[4px] p-8 sm:p-10 shadow-sm max-w-lg mx-auto">
            <div className="text-[11px] font-semibold tracking-[0.14em] text-[#1B7339] uppercase font-heading">
              PUBLIC CERTIFICATE LOOKUP
            </div>
            <h1 className="font-heading font-bold text-2xl sm:text-3xl text-[#121814] mt-2 mb-3">
              Verify License Code
            </h1>
            <p className="text-[14px] text-[#6a716c] mb-6 leading-relaxed">
              Enter an officer's certificate serial or license code below to verify active psychiatric fitness-for-duty clearance.
            </p>

            <form onSubmit={handleVerify} className="space-y-4">
              <div>
                <label className="block text-[12px] font-semibold text-[#121814] mb-1.5">
                  LICENSE / CERTIFICATE SERIAL CODE *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. ALT-CRT-2026-0X4F19-NG"
                  value={licenseCode}
                  onChange={(e) => setLicenseCode(e.target.value)}
                  className="w-full text-[15px] font-heading font-semibold px-4 py-3 bg-[#F8F9FA] border border-[#c9cdca] rounded-[2px] focus:outline-none focus:border-[#1B7339] uppercase tracking-wider text-[#121814]"
                />
              </div>

              <div className="text-[12px] text-[#8a908c]">
                Sample Code: <button type="button" onClick={() => setLicenseCode("ALT-CRT-2026-0X4F19-NG")} className="underline font-mono text-[#1B7339] cursor-pointer">ALT-CRT-2026-0X4F19-NG</button>
              </div>

              <button
                type="submit"
                className="w-full py-3.5 bg-[#1B7339] hover:bg-[#12562b] text-white font-semibold text-[15px] rounded-[2px] transition-colors cursor-pointer"
              >
                Verify Certificate Status &rarr;
              </button>
            </form>
          </div>
        ) : (
          /* RESULT STAGE: VERIFIED CERTIFICATE DISPLAY */
          <div className="space-y-6">
            {/* Demo Status Switcher */}
            <div className="flex items-center gap-2.5 flex-wrap">
              <span className="text-[11px] tracking-[0.1em] text-[#8a908c] font-semibold">
                DEMO STATE SWITCHER:
              </span>
              {(["VALID", "EXPIRED", "REVOKED"] as CertStatus[]).map((k) => (
                <button
                  key={k}
                  onClick={() => setStatus(k)}
                  className={`font-heading text-[11.5px] font-semibold tracking-[0.04em] px-3 py-1.5 rounded-[2px] cursor-pointer border transition-colors ${
                    status === k
                      ? "bg-[#121814] text-[#F8F9FA] border-[#121814]"
                      : "bg-white text-[#6a716c] border-[#c9cdca] hover:border-[#121814]"
                  }`}
                >
                  {k === "VALID" ? "Valid" : k === "EXPIRED" ? "Expired" : "Revoked"}
                </button>
              ))}

              <button
                onClick={() => setIsSearching(true)}
                className="ml-auto text-[12px] text-[#1B7339] hover:underline font-semibold cursor-pointer"
              >
                &larr; Search Another Code
              </button>
            </div>

            {/* RESULT CARD */}
            <div
              className="bg-white border border-[#e2e5e3] rounded-[4px] overflow-hidden shadow-sm"
              style={{ borderTop: `4px solid ${currentData.accent}` }}
            >
              {/* Status Banner */}
              <div
                className="p-8 sm:p-9 border-b border-[#e2e5e3] flex items-center gap-5 sm:gap-6"
                style={{ backgroundColor: currentData.bannerBg }}
              >
                <div
                  className="w-[66px] h-[66px] rounded-full flex items-center justify-center shrink-0 text-3xl font-bold"
                  style={{
                    border: `2px solid ${currentData.accent}`,
                    backgroundColor: currentData.iconBg,
                    color: currentData.accent,
                  }}
                >
                  {currentData.icon}
                </div>
                <div>
                  <h2
                    className="font-heading font-bold text-2xl sm:text-[28px] tracking-[-0.01em] leading-tight"
                    style={{ color: currentData.accent }}
                  >
                    {currentData.title}
                  </h2>
                  <p className="text-[13.5px] text-[#4a514c] mt-1.5 leading-snug">
                    {currentData.sub}
                  </p>
                </div>
              </div>

              {/* Metadata Grid */}
              <div className="p-6 sm:p-9 pt-4">
                <div className="text-[11px] tracking-[0.16em] text-[#8a908c] font-semibold py-4 uppercase">
                  CERTIFICATE RECORD DETAILS
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-[1px] bg-[#e2e5e3] border border-[#e2e5e3] rounded-[3px] overflow-hidden">
                  <div className="bg-white p-4">
                    <div className="text-[11px] tracking-[0.08em] text-[#8a908c] uppercase">
                      Certificate Serial
                    </div>
                    <div className="font-heading font-semibold text-[15.5px] text-[#121814] mt-1 break-all">
                      {activeCode}
                    </div>
                  </div>
                  <div className="bg-white p-4">
                    <div className="text-[11px] tracking-[0.08em] text-[#8a908c] uppercase">
                      Officer Service No.
                    </div>
                    <div className="font-heading font-semibold text-[15.5px] text-[#121814] mt-1">
                      NPF/AR/118432
                    </div>
                  </div>
                  <div className="bg-white p-4">
                    <div className="text-[11px] tracking-[0.08em] text-[#8a908c] uppercase">
                      Issuing Agency
                    </div>
                    <div className="font-heading font-semibold text-[15.5px] text-[#121814] mt-1">
                      Nigeria Police Force
                    </div>
                  </div>
                  <div className="bg-white p-4">
                    <div className="text-[11px] tracking-[0.08em] text-[#8a908c] uppercase">
                      Issue Date
                    </div>
                    <div className="font-heading font-semibold text-[15.5px] text-[#121814] mt-1">
                      14 Feb 2026
                    </div>
                  </div>
                  <div className="bg-white p-4">
                    <div className="text-[11px] tracking-[0.08em] text-[#8a908c] uppercase">
                      EVALUATED ASSIGNMENT TRACK
                    </div>
                    <div className="font-heading font-bold text-[15px] text-[#1B7339] mt-1 flex items-center gap-1.5">
                      <span>🛡️ FIELD DUTY TRACK</span>
                      <span className="text-[10.5px] font-normal text-[#8a908c]">(Checkpoint & Patrol)</span>
                    </div>
                  </div>
                  <div className="bg-white p-4">
                    <div className="text-[11px] tracking-[0.08em] text-[#8a908c] uppercase">
                      Expiration Date
                    </div>
                    <div className="font-heading font-semibold text-[15.5px] text-[#121814] mt-1">
                      {status === "VALID" ? "14 Feb 2027" : "31 Jan 2026"}
                    </div>
                  </div>
                  <div className="bg-white p-4 col-span-1 sm:col-span-2">
                    <div className="text-[11px] tracking-[0.08em] text-[#8a908c] uppercase">
                      CBT Center &amp; Node Verification
                    </div>
                    <div className="font-heading font-semibold text-[15.5px] text-[#121814] mt-1">
                      Ikeja Verified Edge Node, Lagos Command
                    </div>
                  </div>
                </div>

                {/* Duty Limitation Callout */}
                <div
                  className="mt-6 border rounded-[3px] p-5"
                  style={{
                    borderColor: currentData.dutyBorder,
                    backgroundColor: currentData.dutyBg,
                  }}
                >
                  <div
                    className="font-heading font-semibold text-[12px] tracking-[0.1em]"
                    style={{ color: currentData.dutyLabelColor }}
                  >
                    TRACK-RELATIVE FUNCTIONAL LIMITATIONS
                  </div>
                  <p className="text-[14.5px] leading-relaxed text-[#2a302c] mt-2 mb-0">
                    {currentData.dutyText} Evaluated specifically against the operational demands of <strong>FIELD DUTY</strong>.
                  </p>
                </div>

                {/* Section 5 Open Policy Question Callout */}
                <div className="mt-4 p-4 bg-[#b8791f0d] border border-[#b8791f44] rounded-[3px] text-[12.5px] text-[#7a5416] space-y-1.5">
                  <div className="font-heading font-bold text-[13px] text-[#8a5e12] flex items-center gap-1.5">
                    <span>⚠️</span> OPEN POLICY QUESTION (CLINICAL &amp; LEGAL GOVERNANCE)
                  </div>
                  <p className="leading-relaxed m-0">
                    <em>&quot;Whether a fitness-for-duty certificate issued against a <strong>DESK</strong> assessment remains legally valid if that officer is subsequently reassigned to <strong>FIELD</strong> duty.&quot;</em>
                  </p>
                  <div className="text-[11px] text-[#8a5e12] pt-1">
                    Rule: Cross-track reassignment (Desk &rarr; Field) triggers an automatic re-evaluation alert to Agency Command.
                  </div>
                </div>
              </div>
            </div>

            {/* Privacy Note */}
            <div className="flex gap-3 p-4.5 border border-dashed border-[#c9cdca] rounded-[3px] bg-white/80 text-[12.5px] leading-relaxed text-[#6a716c]">
              <span className="text-[#1B7339] text-lg leading-none shrink-0">&bull;</span>
              <p className="m-0">
                This public record confirms certificate status only.{" "}
                <strong className="text-[#4a514c]">
                  No clinical data, assessment content, or medical findings are exposed.
                </strong>{" "}
                Verification reads strictly from the encrypted certificates registry under NDPA compliance.
              </p>
            </div>

            <div className="text-center text-[11.5px] text-[#8a908c] pt-2">
              Verified 21 Jul 2026 &middot; Query ID Q-{status.slice(0, 3)}-8841 &middot; &copy; 2026 Chorus Technology Limited
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
