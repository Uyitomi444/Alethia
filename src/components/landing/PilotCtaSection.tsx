"use client";

import React from "react";

interface PilotCtaSectionProps {
  onOpenPilotModal: () => void;
  onOpenClinicalModal: () => void;
}

export function PilotCtaSection({ onOpenPilotModal, onOpenClinicalModal }: PilotCtaSectionProps) {
  return (
    <section
      id="pilot"
      className="bg-[#0d1210] text-[#F8F9FA] relative overflow-hidden"
    >
      {/* Grid Pattern Overlay */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          backgroundImage:
            "linear-gradient(#ffffff08 1px, transparent 1px), linear-gradient(90deg, #ffffff08 1px, transparent 1px)",
          backgroundSize: "52px 52px",
        }}
      />

      <div className="relative max-w-[900px] mx-auto px-6 sm:px-8 py-20 lg:py-24 text-center">
        <h2 className="font-heading font-bold text-3xl sm:text-[46px] leading-[1.08] tracking-[-0.02em] text-white">
          Run a pilot with your agency.
        </h2>
        <p className="text-base sm:text-[18px] leading-[1.6] text-[#b0b6b1] mt-[22px] mx-auto mb-0 max-w-[600px]">
          We'll scope a proctored assessment cohort at a CBT center in your state and walk your command and clinical leads through the full certification chain.
        </p>

        <div className="flex flex-wrap gap-[14px] justify-center mt-9">
          <button
            onClick={onOpenPilotModal}
            className="font-semibold text-[15px] text-white bg-[#1B7339] px-7.5 py-[15px] rounded-[2px] hover:bg-[#12562b] transition-colors cursor-pointer"
          >
            Schedule Agency Pilot
          </button>
          <button
            onClick={onOpenClinicalModal}
            className="font-semibold text-[15px] text-[#F8F9FA] px-7.5 py-[15px] border border-[#ffffff33] rounded-[2px] hover:bg-white/5 transition-colors cursor-pointer"
          >
            Speak to a Clinical Director
          </button>
        </div>
      </div>
    </section>
  );
}
