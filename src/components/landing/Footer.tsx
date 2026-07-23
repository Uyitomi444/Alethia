"use client";

import Link from "next/link";
import Image from "next/image";
import React from "react";

interface FooterProps {
  onOpenLoginModal: () => void;
  onOpenPilotModal: () => void;
}

export function Footer({ onOpenLoginModal, onOpenPilotModal }: FooterProps) {
  return (
    <footer className="bg-[#121814] text-[#8a908c] border-t border-[#ffffff14]">
      <div className="max-w-[1240px] mx-auto px-6 sm:px-8 py-12 flex flex-wrap gap-8 justify-between items-center">
        {/* Brand & Subtitle */}
        <div className="flex items-center gap-3">
          <Image
            src="/ALETHIA.png"
            alt="Alethia Logo"
            width={34}
            height={34}
            className="h-9 w-auto object-contain rounded-[2px]"
          />
          <div className="leading-snug">
            <div className="font-heading font-bold tracking-[0.14em] text-[#F8F9FA] text-[16px]">
              ALETHIA
            </div>
            <div className="text-[11px] text-[#8a908c]">
              by Chorus Technology Limited &middot; Lagos, Nigeria
            </div>
          </div>
        </div>

        {/* Links */}
        <div className="text-[12.5px] flex flex-wrap gap-6 items-center">
          <a href="#safeguards" className="text-[#8a908c] hover:text-[#5fd18a] transition-colors">
            NDPA Compliance
          </a>
          <a href="#safeguards" className="text-[#8a908c] hover:text-[#5fd18a] transition-colors">
            Clinical Governance
          </a>
          <button
            onClick={onOpenLoginModal}
            className="text-[#8a908c] hover:text-[#5fd18a] transition-colors bg-transparent border-none cursor-pointer"
          >
            Agency Portal
          </button>
          <button
            onClick={onOpenPilotModal}
            className="text-[#8a908c] hover:text-[#5fd18a] transition-colors bg-transparent border-none cursor-pointer"
          >
            Contact
          </button>
        </div>
      </div>

      {/* Copyright Disclaimer */}
      <div className="border-t border-[#ffffff10] py-[18px] px-6 text-center text-[11.5px] text-[#8a908c]">
        &copy; 2026 Chorus Technology Limited. All rights reserved. Alethia is a fitness-for-duty certification platform and does not provide emergency clinical care.
      </div>
    </footer>
  );
}
