"use client";

import React from "react";

const steps = [
  {
    n: "01",
    title: "Agency Scheduling",
    body: "Agency command adds its officers and schedules each one at a CBT center for a proctored session.",
  },
  {
    n: "02",
    title: "Identity Check-In",
    body: "Officers confirm identity via photo capture and voice prompt on arrival. No proxy testing — the record is tied to the person.",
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
      <div className="max-w-[1240px] mx-auto px-4 sm:px-8 py-16 sm:py-24">
        <div className="max-w-[720px]">
          <div className="text-[12px] font-semibold tracking-[0.18em] text-[#5fd18a] uppercase">
            HOW IT WORKS
          </div>
          <h2 className="font-heading font-bold text-2xl sm:text-4xl lg:text-[40px] leading-[1.12] tracking-[-0.015em] mt-3 sm:mt-4 mb-0 text-white">
            Structured intake. Proctored throughout. No unmonitored testing.
          </h2>
          <p className="text-sm sm:text-base lg:text-[17px] leading-[1.65] text-[#b0b6b1] mt-4 sm:mt-5 mb-0">
            Officers report to verified CBT centers and complete structured psychological assessments on dedicated workstations under continuous proctoring.
          </p>
        </div>

        {/* Steps Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6 mt-12 sm:mt-14">
          {steps.map((s) => (
            <div
              key={s.n}
              className="border border-[#ffffff1a] bg-[#ffffff08] p-5 sm:p-[26px] rounded-[3px] flex flex-col justify-between"
            >
              <div>
                <div className="font-heading font-bold text-[12.5px] sm:text-[13px] tracking-[0.1em] text-[#5fd18a]">
                  STEP {s.n}
                </div>
                <div className="font-heading font-semibold text-lg sm:text-[20px] text-white mt-3 leading-[1.2]">
                  {s.title}
                </div>
                <p className="text-[13.5px] sm:text-[14px] leading-[1.6] text-[#a7ada9] mt-3 mb-0">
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
