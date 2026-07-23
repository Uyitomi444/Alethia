"use client";

import React from "react";

const partners = [
  { abbr: "NPF", name: "Nigeria Police Force" },
  { abbr: "NSCDC", name: "Civil Defence Corps" },
  { abbr: "DSS", name: "Dept. of State Services" },
  { abbr: "ALPSPN", name: "Licensed Private Security Practitioners" },
  { abbr: "NSCC", name: "Clinical Governance Boards" },
];

export function AgenciesSection() {
  return (
    <section id="agencies" className="bg-[#eef0ef]">
      <div className="max-w-[1240px] mx-auto px-6 sm:px-8 py-20">
        <div className="text-[12px] font-semibold tracking-[0.18em] text-[#1B7339] text-center uppercase">
          04 &mdash; BUILT FOR NIGERIAN COMMAND STRUCTURES
        </div>
        <h2 className="font-heading font-bold text-2xl sm:text-[30px] text-center text-[#121814] mt-3.5 mb-0 tracking-[-0.01em]">
          Designed with agency and clinical governance in mind
        </h2>

        {/* Agency Cards Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4 mt-11">
          {partners.map((p, idx) => (
            <div
              key={idx}
              className="bg-white border border-[#e2e5e3] rounded-[3px] p-[26px_18px] text-center flex flex-col justify-center items-center"
            >
              <div className="font-heading font-bold text-[22px] tracking-[0.04em] text-[#121814]">
                {p.abbr}
              </div>
              <div className="text-[11.5px] text-[#6a716c] mt-2 leading-[1.4]">
                {p.name}
              </div>
            </div>
          ))}
        </div>

        {/* Disclaimer */}
        <p className="text-center text-[12.5px] text-[#8a908c] mt-6 mb-0">
          Alethia is an independent platform. Agency names reflect the sectors served and do not imply endorsement.
        </p>
      </div>
    </section>
  );
}
