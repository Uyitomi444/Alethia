"use client";

import Link from "next/link";
import React from "react";

interface LoginModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function LoginModal({ isOpen, onClose }: LoginModalProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-rise">
      <div className="bg-[#121814] border border-[#ffffff1a] rounded-[4px] max-w-md w-full p-6 sm:p-8 relative shadow-2xl text-white">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-[#8a908c] hover:text-white font-heading text-xl cursor-pointer"
        >
          &times;
        </button>

        <div className="flex items-center gap-2.5 mb-2">
          <div className="w-2 h-2 rounded-full bg-[#5fd18a]" />
          <span className="text-[11px] font-semibold tracking-[0.14em] text-[#5fd18a] uppercase font-heading">
            ALETHIA ACCESS GATEWAY
          </span>
        </div>

        <h3 className="font-heading font-bold text-2xl text-white mt-1 mb-2">
          Get Started
        </h3>
        <p className="text-[13.5px] text-[#8a908c] mb-6 leading-relaxed">
          Select an option below to enter your secure workspace or verify an active fitness-for-duty certificate.
        </p>

        <div className="flex flex-col gap-4">
          {/* Button 1: Enter Portal */}
          <Link
            href="/auth"
            onClick={onClose}
            className="group w-full flex items-center justify-between p-5 bg-[#1B7339] hover:bg-[#12562b] text-white border border-[#1B7339] rounded-[2px] transition-all cursor-pointer"
          >
            <div>
              <div className="font-heading font-bold text-[17px]">
                Enter Portal
              </div>
              <div className="text-[12.5px] text-white/80 mt-0.5">
                Authenticate for Agency, Psychiatrist, Proctor or Lead access
              </div>
            </div>
            <span className="font-heading font-bold text-xl group-hover:translate-x-1 transition-transform">
              &rarr;
            </span>
          </Link>

          {/* Button 2: Officer Workstation (Take Assessment) */}
          <Link
            href="/officer-station"
            onClick={onClose}
            className="group w-full flex items-center justify-between p-5 bg-[#ffffff05] hover:bg-[#ffffff0e] text-white border border-[#ffffff1a] rounded-[2px] transition-all cursor-pointer"
          >
            <div>
              <div className="font-heading font-bold text-[17px] text-[#e5a93b]">
                Officer Workstation
              </div>
              <div className="text-[12.5px] text-[#8a908c] mt-0.5">
                Enter your 6-digit access PIN to take your proctored assessment
              </div>
            </div>
            <span className="font-heading font-bold text-xl text-[#e5a93b] group-hover:translate-x-1 transition-transform">
              &rarr;
            </span>
          </Link>

          {/* Button 3: View Certification */}
          <Link
            href="/verify"
            onClick={onClose}
            className="group w-full flex items-center justify-between p-5 bg-[#ffffff08] hover:bg-[#ffffff14] text-white border border-[#ffffff26] rounded-[2px] transition-all cursor-pointer"
          >
            <div>
              <div className="font-heading font-bold text-[17px] text-[#5fd18a]">
                View Certification
              </div>
              <div className="text-[12.5px] text-[#8a908c] mt-0.5">
                Enter license or certificate serial code to verify status
              </div>
            </div>
            <span className="font-heading font-bold text-xl text-[#5fd18a] group-hover:translate-x-1 transition-transform">
              &rarr;
            </span>
          </Link>
        </div>
      </div>
    </div>
  );
}
