"use client";

import React from "react";

interface HeroSectionProps {
  onOpenPilotModal: () => void;
}

export function HeroSection({ onOpenPilotModal }: HeroSectionProps) {
  return (
    <header
      id="top"
      className="relative bg-[#0d1210] text-[#F8F9FA] overflow-hidden"
    >
      {/* 52px Grid Overlay */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          backgroundImage:
            "linear-gradient(#ffffff08 1px, transparent 1px), linear-gradient(90deg, #ffffff08 1px, transparent 1px)",
          backgroundSize: "52px 52px",
        }}
      />

      {/* Radar Sweep Reticle Decoration */}
      <div className="absolute top-[-160px] right-[-160px] w-[620px] h-[620px] pointer-events-none opacity-50 hidden md:block">
        <div className="absolute inset-0 rounded-full border border-[#1B733955]" />
        <div className="absolute inset-[110px] rounded-full border border-[#1B733944]" />
        <div className="absolute inset-[220px] rounded-full border border-dashed border-[#1B733966] animate-sweep" />
        <div className="absolute top-1/2 left-0 right-0 h-[1px] bg-[#1B733933]" />
        <div className="absolute left-1/2 top-0 bottom-0 w-[1px] bg-[#1B733933]" />
      </div>

      {/* Hero Content Container */}
      <div className="relative max-w-[1240px] mx-auto px-6 sm:px-8 pt-20 pb-24 lg:pt-24 lg:pb-28">
        {/* Status Pill */}
        <div className="inline-flex items-center gap-2.5 border border-[#1B733966] bg-[#1B73391a] px-3.5 py-1.5 rounded-[2px] text-[10px] sm:text-[11.5px] font-semibold tracking-[0.12em] sm:tracking-[0.14em] text-[#5fd18a] uppercase max-w-full">
          <span className="w-1.5 h-1.5 rounded-full bg-[#5fd18a] shadow-[0_0_0_3px_#5fd18a33] shrink-0" />
          <span className="leading-snug break-words">
            NIGERIA'S FIRST RECURRING PSYCHIATRIC FITNESS-FOR-DUTY PLATFORM
          </span>
        </div>

        {/* Hero Title */}
        <h1 className="font-heading font-bold text-4xl sm:text-6xl lg:text-[64px] leading-[1.04] tracking-[-0.02em] mt-7 mb-0 max-w-[900px]">
          Certify the mind
          <br className="hidden sm:block" /> behind the trigger.
        </h1>

        {/* Subtitle */}
        <p className="text-base sm:text-lg lg:text-[19px] leading-[1.6] text-[#b9beba] max-w-[620px] mt-6.5 mb-0">
          Alethia delivers proctored, recurring psychiatric fitness-for-duty
          certification for Nigeria's armed and private security personnel —
          administered at verified CBT centers, reviewed by licensed
          psychiatrists, and defensible on record.
        </p>

        {/* Action Buttons */}
        <div className="flex flex-col sm:flex-row gap-3.5 mt-9">
          <button
            onClick={onOpenPilotModal}
            className="inline-flex items-center justify-center gap-2.5 text-[15px] font-semibold text-white bg-[#1B7339] px-7 py-3.5 rounded-[2px] hover:bg-[#12562b] transition-colors cursor-pointer w-full sm:w-auto"
          >
            Schedule an Agency Pilot &rarr;
          </button>
          <a
            href="#how"
            className="inline-flex items-center justify-center text-[15px] font-semibold text-[#F8F9FA] px-7 py-3.5 border border-[#ffffff33] rounded-[2px] hover:bg-white/5 transition-colors w-full sm:w-auto"
          >
            See the CBT Center Model
          </a>
        </div>

        {/* Metric Stats Band */}
        <div className="flex flex-wrap gap-8 sm:gap-[44px] mt-16 pt-8.5 border-t border-[#ffffff14]">
          <div>
            <div className="font-heading font-bold text-2xl sm:text-[30px] text-white">
              36
            </div>
            <div className="text-[12.5px] text-[#8a908c] mt-1">
              States + FCT coverage roadmap
            </div>
          </div>
          <div>
            <div className="font-heading font-bold text-2xl sm:text-[30px] text-white">
              100%
            </div>
            <div className="text-[12.5px] text-[#8a908c] mt-1">
              Biometric-verified, proctored intake
            </div>
          </div>
          <div>
            <div className="font-heading font-bold text-2xl sm:text-[30px] text-white">
              NDPA
            </div>
            <div className="text-[12.5px] text-[#8a908c] mt-1">
              Compliant clinical data handling
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
