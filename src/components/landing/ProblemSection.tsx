"use client";

import React from "react";

export function ProblemSection() {
  return (
    <section id="platform" className="max-w-[1240px] mx-auto px-6 sm:px-8 py-20 lg:py-24">
      <div className="max-w-[720px]">
        <div className="text-[12px] font-semibold tracking-[0.18em] text-[#1B7339] uppercase">
          01 &mdash; WHY NOW
        </div>
        <h2 className="font-heading font-bold text-3xl sm:text-[40px] leading-[1.1] tracking-[-0.015em] mt-4 mb-0 text-[#121814]">
          A firearm is issued once. Fitness of mind is never re-checked.
        </h2>
        <p className="text-base sm:text-[17px] leading-[1.65] text-[#4a514c] mt-5 mb-0">
          Across the NPF, NSCDC and licensed private security firms, officers are armed for years without a single recurring psychological review. The cost of an unfit officer is not measured in downtime — it is measured in lives, liability and public trust.
        </p>
      </div>

      {/* Ledger Hairline Gap Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-[1px] bg-[#e2e5e3] border border-[#e2e5e3] mt-13 rounded-[3px] overflow-hidden">
        {/* Card 1 */}
        <div className="bg-white p-8">
          <div className="font-heading font-bold text-[34px] text-[#1B7339] leading-tight">
            One-time
          </div>
          <div className="text-[15px] font-semibold text-[#121814] mt-2.5">
            Screening at recruitment only
          </div>
          <p className="text-[14px] leading-[1.6] text-[#6a716c] mt-2">
            Psychological state at intake tells you nothing about the officer five years and countless deployments later.
          </p>
        </div>

        {/* Card 2 */}
        <div className="bg-white p-8">
          <div className="font-heading font-bold text-[34px] text-[#b8791f] leading-tight">
            Undefensible
          </div>
          <div className="text-[15px] font-semibold text-[#121814] mt-2.5">
            No auditable record
          </div>
          <p className="text-[14px] leading-[1.6] text-[#6a716c] mt-2">
            When an incident occurs, commands have no documented, defensible chain of fitness assessment to rely on.
          </p>
        </div>

        {/* Card 3 */}
        <div className="bg-white p-8">
          <div className="font-heading font-bold text-[34px] text-[#b83a2f] leading-tight">
            Unmonitored
          </div>
          <div className="text-[15px] font-semibold text-[#121814] mt-2.5">
            Deterioration goes unseen
          </div>
          <p className="text-[14px] leading-[1.6] text-[#6a716c] mt-2">
            Stress, trauma and burnout accumulate silently. Without recurring review, warning signs surface only after harm.
          </p>
        </div>
      </div>
    </section>
  );
}
