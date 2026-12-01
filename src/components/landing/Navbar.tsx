"use client";

import Link from "next/link";
import Image from "next/image";
import React, { useEffect, useState } from "react";

const PORTAL: Record<string, string> = { agency: "/agency", proctor: "/proctor", psychiatrist: "/psychiatrist" };

export function Navbar() {
  // Signed in already? Then the button goes straight to their portal.
  const [portal, setPortal] = useState<string | null>(null);
  useEffect(() => {
    fetch("/api/auth/me", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => setPortal(d?.user?.role ? PORTAL[d.user.role] ?? null : null))
      .catch(() => {});
  }, []);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <nav className="sticky top-0 z-[100] bg-[#F8F9FA]/95 backdrop-blur-md border-b border-[#e2e5e3]">
      <div className="max-w-[1240px] mx-auto px-4 sm:px-8 py-3.5 flex items-center justify-between gap-4">
        {/* Brand Logo & Title */}
        <Link href="#top" className="flex items-center gap-2.5 shrink-0 group">
          <div className="h-9 w-9 relative shrink-0 flex items-center">
            <Image
              src="/ALETHIA.png"
              alt="Alethia Logo"
              width={36}
              height={36}
              className="h-9 w-auto object-contain rounded-[2px]"
              priority
            />
          </div>
          <div className="leading-none">
            <div className="font-heading font-bold text-[18px] sm:text-[19px] tracking-[0.14em] text-[#121814]">
              ALETHIA
            </div>
            <div className="text-[9.5px] sm:text-[10px] tracking-[0.06em] text-[#5c635e] mt-0.5">
              by Chorus Technology Limited
            </div>
          </div>
        </Link>

        {/* Desktop Navigation Section Links */}
        <div className="hidden md:flex items-center gap-7 text-[13.5px] font-medium text-[#3a413c]">
          <a href="#how" className="hover:text-[#1B7339] transition-colors">
            How it works
          </a>
          <a href="#safeguards" className="hover:text-[#1B7339] transition-colors">
            Safeguards
          </a>
          <a href="#portals" className="hover:text-[#1B7339] transition-colors">
            Portals
          </a>
          <Link href="/verify" className="hover:text-[#1B7339] transition-colors">
            Check a certificate
          </Link>
        </div>

        {/* Sign In CTA */}
        <div className="flex items-center gap-3">
          <Link
            href={portal ?? "/auth"}
            className="text-[12.5px] sm:text-[13px] font-semibold text-white bg-[#1B7339] px-4 py-2 sm:px-5 sm:py-2.5 rounded-[2px] hover:bg-[#12562b] transition-colors shadow-none text-center"
          >
            {portal ? "Go to my portal" : "Sign In"}
          </Link>

          {/* Mobile Menu Toggle */}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="md:hidden p-2 text-[#121814] hover:text-[#1B7339] focus:outline-none"
            aria-label="Toggle navigation menu"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              {mobileMenuOpen ? (
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              ) : (
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
              )}
            </svg>
          </button>
        </div>
      </div>

      {/* Mobile Dropdown */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t border-[#e2e5e3] bg-[#F8F9FA] px-4 py-3 flex flex-col gap-2.5 text-[14px] font-medium text-[#3a413c]">
          <a
            href="#how"
            onClick={() => setMobileMenuOpen(false)}
            className="py-1.5 hover:text-[#1B7339] transition-colors"
          >
            How it works
          </a>
          <a
            href="#safeguards"
            onClick={() => setMobileMenuOpen(false)}
            className="py-1.5 hover:text-[#1B7339] transition-colors"
          >
            Safeguards
          </a>
          <a
            href="#portals"
            onClick={() => setMobileMenuOpen(false)}
            className="py-1.5 hover:text-[#1B7339] transition-colors"
          >
            Portals
          </a>
          <Link href="/verify" onClick={() => setMobileMenuOpen(false)} className="py-1.5 hover:text-[#1B7339] transition-colors">
            Check a certificate
          </Link>
        </div>
      )}
    </nav>
  );
}
