"use client";

import React from "react";
import Link from "next/link";

interface PortalCard {
  role: string;
  description: string;
  href: string;
  caption?: string;
  badge: string;
}

const PORTALS: PortalCard[] = [
  {
    role: "Agency Admin",
    description: "Manage candidate rosters, schedule evaluations, and review agency compliance records.",
    href: "/auth",
    badge: "AGENCY",
  },
  {
    role: "Proctor",
    description: "Verify officer identities, issue station access PINs, and monitor the testing hall.",
    href: "/auth",
    badge: "CBT CENTER",
  },
  {
    role: "Psychiatrist",
    description: "Review clinical responses and voice prompts to issue signed determination certificates.",
    href: "/auth",
    badge: "CLINICAL",
  },
  {
    role: "Officer Station",
    description: "Complete secured psychiatric fitness questionnaire and verified voice evaluation.",
    href: "/officer-station",
    caption: "For officers at a registered CBT workstation",
    badge: "WORKSTATION",
  },
];

export function PortalAccessSection() {
  return (
    <section
      id="portals"
      className="bg-[#121814] text-[#F8F9FA] border-b border-[#ffffff14] py-16 sm:py-20 relative overflow-hidden"
    >
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          backgroundImage:
            "linear-gradient(#ffffff05 1px, transparent 1px), linear-gradient(90deg, #ffffff05 1px, transparent 1px)",
          backgroundSize: "40px 40px",
        }}
      />

      <div className="relative max-w-[1240px] mx-auto px-4 sm:px-8">
        <div className="max-w-[720px] mb-10 sm:mb-12">
          <div className="inline-flex items-center gap-2 border border-[#1B733966] bg-[#1B73391a] px-3 py-1 rounded-[2px] text-[11px] font-semibold tracking-[0.12em] text-[#5fd18a] uppercase mb-3">
            <span className="w-1.5 h-1.5 rounded-full bg-[#5fd18a]" />
            SECURE PORTAL ACCESS
          </div>
          <h2 className="font-heading font-bold text-2xl sm:text-4xl text-white tracking-[-0.01em]">
            Access Your Portal
          </h2>
          <p className="text-[14px] sm:text-[15.5px] text-[#a7ada9] mt-2.5 leading-relaxed">
            Select your assigned role to access authentication or begin an evaluation at a registered workstation.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
          {PORTALS.map((portal) => (
            <Link
              key={portal.role}
              href={portal.href}
              // The station needs a full page load to get its camera/microphone permissions.
              onClick={(e) => {
                if (portal.href !== "/officer-station") return;
                e.preventDefault();
                window.location.href = portal.href;
              }}
              className="group flex flex-col justify-between p-5 sm:p-6 bg-[#18201a] border border-[#ffffff14] hover:border-[#5fd18a]/60 rounded-[2px] transition-all duration-200 hover:-translate-y-0.5"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-3">
                  <span className="text-[10px] font-mono tracking-[0.1em] text-[#5fd18a] uppercase bg-[#1B7339]/20 px-2 py-0.5 rounded-[2px] border border-[#1B7339]/40">
                    {portal.badge}
                  </span>
                  <span className="text-[#8a908c] group-hover:text-[#5fd18a] text-[14px] transition-colors">
                    &rarr;
                  </span>
                </div>
                <h3 className="font-heading font-bold text-lg sm:text-[19px] text-white group-hover:text-[#5fd18a] transition-colors mb-2">
                  {portal.role}
                </h3>
                <p className="text-[12.5px] sm:text-[13px] text-[#8a908c] leading-relaxed">
                  {portal.description}
                </p>
              </div>

              {portal.caption && (
                <div className="mt-4 pt-3 border-t border-[#ffffff0f] text-[11px] font-medium text-[#5fd18a]">
                  {portal.caption}
                </div>
              )}
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
