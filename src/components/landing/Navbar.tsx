"use client";

import Link from "next/link";
import Image from "next/image";
import React from "react";

interface NavbarProps {
  onOpenLoginModal: () => void;
  onOpenPilotModal: () => void;
}

export function Navbar({ onOpenLoginModal, onOpenPilotModal }: NavbarProps) {
  return (
    <nav className="sticky top-0 z-[100] bg-[#F8F9FA]/90 backdrop-blur-md border-b border-[#e2e5e3]">
      <div className="max-w-[1240px] mx-auto px-6 sm:px-8 py-3.5 flex items-center justify-between gap-6 sm:gap-10">
        {/* Brand Logo & Title */}
        <Link href="#top" className="flex items-center gap-3 shrink-0 group">
          <div className="h-10 relative shrink-0 flex items-center">
            <Image
              src="/ALETHIA.png"
              alt="Alethia Logo"
              width={40}
              height={40}
              className="h-10 w-auto object-contain rounded-[2px]"
            />
          </div>
          <div className="leading-none">
            <div className="font-heading font-bold text-[19px] tracking-[0.14em] text-[#121814]">
              ALETHIA
            </div>
            <div className="hidden sm:block text-[10px] tracking-[0.06em] text-[#5c635e] mt-0.5">
              by Chorus Technology Limited
            </div>
          </div>
        </Link>

        {/* Navigation Section Links */}
        <div className="hidden lg:flex items-center gap-[26px] text-[13.5px] font-medium text-[#3a413c]">
          <a href="#platform" className="hover:text-[#1B7339] transition-colors">
            Why Now
          </a>
          <a href="#how" className="hover:text-[#1B7339] transition-colors">
            CBT Model
          </a>
          <a href="#safeguards" className="hover:text-[#1B7339] transition-colors">
            Safeguards
          </a>
          <a href="#agencies" className="hover:text-[#1B7339] transition-colors">
            Command
          </a>
          <a href="#faq" className="hover:text-[#1B7339] transition-colors">
            FAQ
          </a>
        </div>

        {/* Action CTAs */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0 ml-auto lg:ml-0">
          <button
            onClick={onOpenLoginModal}
            className="text-[12.5px] sm:text-[13px] font-semibold text-[#121814] px-3.5 sm:px-4 py-2 border border-[#c9cdca] rounded-[2px] hover:border-[#121814] transition-colors bg-transparent cursor-pointer"
          >
            Get Started
          </button>
          <button
            onClick={onOpenPilotModal}
            className="hidden sm:block text-[12.5px] sm:text-[13px] font-semibold text-white bg-[#1B7339] px-4 py-2.5 rounded-[2px] hover:bg-[#12562b] transition-colors cursor-pointer shadow-none"
          >
            Schedule Agency Pilot
          </button>
        </div>
      </div>
    </nav>
  );
}
