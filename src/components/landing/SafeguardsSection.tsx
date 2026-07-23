"use client";

import React from "react";

const safeguards = [
  {
    title: "Human-certified verdicts",
    body: "Scoring is structured and flagged by the platform, but every determination is signed off by a licensed psychiatrist.",
  },
  {
    title: "Escalation, not sanction",
    body: "An unfit flag opens a clinical review and referral pathway — it never triggers an automatic disciplinary action.",
  },
  {
    title: "Standardised instruments",
    body: "Validated psychiatric assessment instruments administered identically across every center and every cohort.",
  },
  {
    title: "Full audit trail",
    body: "Every intake, proctor session and clinical sign-off is time-stamped and retained for defensible record-keeping.",
  },
];

export function SafeguardsSection() {
  return (
    <section
      id="safeguards"
      className="max-w-[1240px] mx-auto px-6 sm:px-8 py-20 lg:py-24"
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-start">
        {/* Left Column - Copy & Visual Graphic */}
        <div className="lg:col-span-6">
          <div className="text-[12px] font-semibold tracking-[0.18em] text-[#1B7339] uppercase">
            03 &mdash; CLINICAL SAFEGUARDS
          </div>
          <h2 className="font-heading font-bold text-3xl sm:text-[40px] leading-[1.1] tracking-[-0.015em] mt-4 mb-0 text-[#121814]">
            Every result is reviewed by a licensed human.
          </h2>
          <p className="text-base sm:text-[17px] leading-[1.65] text-[#4a514c] mt-5 mb-0">
            Alethia does not issue automated verdicts. The platform structures, scores and flags — but a licensed psychiatrist certifies. A determination of unfitness triggers escalation, never an automatic sanction.
          </p>

          {/* Clinical Workspace Visual Preview */}
          <div className="mt-8 border border-[#e2e5e3] rounded-[3px] overflow-hidden bg-white p-5">
            <div className="flex items-center justify-between pb-3 border-b border-[#e2e5e3]">
              <div className="flex items-center gap-2">
                <div className="w-2.5 h-2.5 rounded-full bg-[#1B7339]" />
                <span className="font-heading text-[12px] font-bold tracking-[0.08em] text-[#121814] uppercase">
                  Clinical Review Workspace
                </span>
              </div>
              <span className="text-[10px] font-mono text-[#5c635e] bg-[#F8F9FA] px-2 py-0.5 border border-[#e2e5e3] rounded-[2px]">
                NPF-COHORT-402
              </span>
            </div>

            <div className="mt-4 space-y-3">
              <div className="flex items-center justify-between p-3 bg-[#F8F9FA] border border-[#e2e5e3] rounded-[2px]">
                <div>
                  <div className="text-[12px] font-bold text-[#121814]">
                    Officer Assessment #892-F
                  </div>
                  <div className="text-[11px] text-[#6a716c]">
                    Proctored CBT Intake &bull; Ikeja Center 04
                  </div>
                </div>
                <span className="text-[11px] font-semibold text-[#1B7339] bg-[#1B7339]/10 px-2 py-1 rounded-[2px]">
                  Pending Sign-off
                </span>
              </div>

              <div className="p-3 bg-[#121814] text-white rounded-[2px]">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-[#a7ada9]">Psychiatric Risk Index</span>
                  <span className="font-mono text-[#5fd18a]">CLEAR (0.12)</span>
                </div>
                <div className="w-full h-1.5 bg-white/10 rounded-full mt-2 overflow-hidden">
                  <div className="w-[12%] h-full bg-[#5fd18a]" />
                </div>
              </div>

              <div className="flex items-center justify-between pt-2 text-[11px] text-[#5c635e]">
                <span>Certified by: Dr. A. Bello, FMCPsy</span>
                <span className="font-mono">NDPA Encrypted</span>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column - Safeguard Cards */}
        <div className="lg:col-span-6 flex flex-col gap-[1px] bg-[#e2e5e3] border border-[#e2e5e3] rounded-[3px] overflow-hidden">
          {safeguards.map((g, idx) => (
            <div key={idx} className="bg-white p-[26px_28px]">
              <div className="font-heading font-semibold text-[18px] text-[#121814]">
                {g.title}
              </div>
              <p className="text-[14.5px] leading-[1.6] text-[#6a716c] mt-2 mb-0">
                {g.body}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
