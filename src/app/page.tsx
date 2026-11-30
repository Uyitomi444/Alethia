"use client";

import React from "react";
import { Navbar } from "@/components/landing/Navbar";
import { HeroSection } from "@/components/landing/HeroSection";
import { PortalAccessSection } from "@/components/landing/PortalAccessSection";
import { CbtModelSection } from "@/components/landing/CbtModelSection";
import { SafeguardsSection } from "@/components/landing/SafeguardsSection";
import { Footer } from "@/components/landing/Footer";

export default function Home() {
  return (
    <div className="relative min-h-screen bg-[#F8F9FA] text-[#121814] selection:bg-[#1B7339] selection:text-white">
      {/* Navbar: logo, links (How it works, Safeguards, Portals), "Sign In" -> /auth */}
      <Navbar />

      <main className="w-full">
        {/* Hero: headline, subtitle, "Portal Access" (#portals), "How it works" (#how) */}
        <HeroSection />

        {/* Portal Access (#portals): 4 cards for Agency Admin, Proctor, Psychiatrist, Officer Station */}
        <PortalAccessSection />

        {/* How it works (#how): 4 steps */}
        <CbtModelSection />

        {/* Safeguards (#safeguards): 4 cards */}
        <SafeguardsSection />
      </main>

      {/* Footer: © 2026 Chorus Technology Limited */}
      <Footer />
    </div>
  );
}
