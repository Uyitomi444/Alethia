"use client";

import React from "react";

export function HeroSection() {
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
      <div className="absolute top-[-160px] right-[-160px] w-[620px] h-[620px] pointer-events-none opacity-40 hidden md:block">
        <div className="absolute inset-0 rounded-full border border-[#1B733955]" />
        <div className="absolute inset-[110px] rounded-full border border-[#1B733944]" />
        <div className="absolute inset-[220px] rounded-full border border-dashed border-[#1B733966]" />
        <div className="absolute top-1/2 left-0 right-0 h-[1px] bg-[#1B733933]" />
        <div className="absolute left-1/2 top-0 bottom-0 w-[1px] bg-[#1B733933]" />
      </div>

      {/* Hero Content Container */}
      <div className="relative max-w-[1240px] mx-auto px-4 sm:px-8 pt-16 pb-20 sm:pt-24 sm:pb-28">
        {/* Status Pill */}
        <div className="inline-flex items-center gap-2 border border-[#1B733966] bg-[#1B73391a] px-3 py-1.5 rounded-[2px] text-[10px] sm:text-[11.5px] font-semibold tracking-[0.12em] text-[#5fd18a] uppercase max-w-full">
          <span className="w-1.5 h-1.5 rounded-full bg-[#5fd18a] shadow-[0_0_0_3px_#5fd18a33] shrink-0" />
          <span className="leading-snug break-words">
            RECURRING PSYCHIATRIC FITNESS-FOR-DUTY CERTIFICATION
          </span>
        </div>

        {/* Hero Title */}
        <h1 className="font-heading font-bold text-3xl sm:text-5xl lg:text-[62px] leading-[1.08] tracking-[-0.02em] mt-6 sm:mt-7 mb-0 max-w-[900px] text-white">
          Certify the mind
          <br className="hidden sm:block" /> behind the trigger.
        </h1>

        {/* Subtitle */}
        <p className="text-base sm:text-lg lg:text-[19px] leading-[1.6] text-[#b9beba] max-w-[620px] mt-5 sm:mt-6.5 mb-0">
          Alethia delivers proctored, recurring psychiatric fitness-for-duty
          certification for Nigeria&apos;s armed and private security personnel —
          administered at verified CBT centers, reviewed by licensed
          psychiatrists, and defensible on record.
        </p>

        {/* Action Buttons */}
        <div className="flex flex-col sm:flex-row gap-3.5 mt-8 sm:mt-9">
          <a
            href="#portals"
            className="inline-flex items-center justify-center gap-2 text-[14.5px] sm:text-[15px] font-semibold text-white bg-[#1B7339] px-6 sm:px-7 py-3.5 rounded-[2px] hover:bg-[#12562b] transition-colors cursor-pointer text-center"
          >
            Portal Access &rarr;
          </a>
          <a
            href="#how"
            className="inline-flex items-center justify-center text-[14.5px] sm:text-[15px] font-semibold text-[#F8F9FA] px-6 sm:px-7 py-3.5 border border-[#ffffff33] rounded-[2px] hover:bg-white/5 transition-colors text-center"
          >
            How it works
          </a>
        </div>
      </div>
    </header>
  );
}
