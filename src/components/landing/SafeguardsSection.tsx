"use client";

import React from "react";

const safeguards = [
  {
    title: "Human-certified",
    body: "Scoring is structured and flagged by the platform, but every determination is signed off by a licensed psychiatrist.",
  },
  {
    title: "Escalation not sanction",
    body: "An unfit flag opens a clinical review and referral pathway — it never triggers an automatic disciplinary action.",
  },
  {
    title: "Standardised questionnaire",
    body: "Standardised questionnaire, identical at every center.",
  },
  {
    title: "Audit trail",
    body: "Every intake, proctor session and clinical sign-off is time-stamped and retained for defensible record-keeping.",
  },
];

export function SafeguardsSection() {
  return (
    <section
      id="safeguards"
      className="max-w-[1240px] mx-auto px-4 sm:px-8 py-16 sm:py-24"
    >
      <div className="max-w-[720px] mb-10 sm:mb-14">
        <div className="text-[12px] font-semibold tracking-[0.18em] text-[#1B7339] uppercase">
          SAFEGUARDS
        </div>
        <h2 className="font-heading font-bold text-2xl sm:text-4xl lg:text-[40px] leading-[1.12] tracking-[-0.015em] mt-3 sm:mt-4 mb-0 text-[#121814]">
          Clinical rigor with protective oversight.
        </h2>
        <p className="text-sm sm:text-base lg:text-[17px] leading-[1.65] text-[#4a514c] mt-4 sm:mt-5 mb-0">
          Alethia does not issue automated verdicts. The platform structures, scores, and flags — but a licensed psychiatrist certifies. A determination of unfitness triggers escalation, never an automatic sanction.
        </p>
      </div>

      {/* 4 Safeguard Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6">
        {safeguards.map((g, idx) => (
          <div
            key={idx}
            className="bg-white border border-[#e2e5e3] p-6 sm:p-8 rounded-[3px] shadow-[0_1px_3px_rgba(0,0,0,0.03)]"
          >
            <div className="flex items-center gap-2.5 mb-3">
              <span className="w-2 h-2 rounded-full bg-[#1B7339]" />
              <div className="font-heading font-semibold text-lg sm:text-[19px] text-[#121814]">
                {g.title}
              </div>
            </div>
            <p className="text-[13.5px] sm:text-[14.5px] leading-[1.6] text-[#6a716c] mb-0">
              {g.body}
            </p>
          </div>
        ))}
      </div>
    </section>
  );
}
