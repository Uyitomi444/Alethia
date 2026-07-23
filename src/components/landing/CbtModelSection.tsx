"use client";

import React from "react";

const steps = [
  {
    n: "01",
    title: "Agency Scheduling",
    body: "Command uploads the officer cohort. Alethia assigns each officer to a verified CBT center and a proctored slot.",
  },
  {
    n: "02",
    title: "Biometric Check-In",
    body: "Officers verify identity via biometric capture on arrival. No proxy testing — the record is tied to the person.",
  },
  {
    n: "03",
    title: "Proctored Assessment",
    body: "On a secured desktop workstation with a noise-cancelling USB headset, under continuous proctor supervision.",
  },
  {
    n: "04",
    title: "Clinical Certification",
    body: "A licensed psychiatrist reviews structured output and issues a defensible fitness-for-duty determination.",
  },
];

export function CbtModelSection() {
  return (
    <section id="how" className="bg-[#121814] text-[#F8F9FA]">
      <div className="max-w-[1240px] mx-auto px-6 sm:px-8 py-20 lg:py-24">
        <div className="max-w-[720px]">
          <div className="text-[12px] font-semibold tracking-[0.18em] text-[#5fd18a] uppercase">
            02 &mdash; THE CBT CENTER MODEL
          </div>
          <h2 className="font-heading font-bold text-3xl sm:text-[40px] leading-[1.1] tracking-[-0.015em] mt-4 mb-0 text-white">
            Structured intake. Proctored throughout. No phone-based testing.
          </h2>
          <p className="text-base sm:text-[17px] leading-[1.65] text-[#b0b6b1] mt-5 mb-0">
            Officers report to verified CBT centers across Nigerian states — JAMB-style — and complete assessment on secured desktop workstations under continuous proctoring.
          </p>
        </div>

        {/* Steps Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mt-14">
          {steps.map((s) => (
            <div
              key={s.n}
              className="border border-[#ffffff1a] bg-[#ffffff08] p-[26px] rounded-[3px] relative flex flex-col justify-between"
            >
              <div>
                <div className="font-heading font-bold text-[13px] tracking-[0.1em] text-[#5fd18a]">
                  STEP {s.n}
                </div>
                <div className="font-heading font-semibold text-[20px] text-white mt-3.5 leading-[1.15]">
                  {s.title}
                </div>
                <p className="text-[14px] leading-[1.6] text-[#a7ada9] mt-3">
                  {s.body}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
