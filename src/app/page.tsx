"use client";

import React, { useState } from "react";
import { Navbar } from "@/components/landing/Navbar";
import { HeroSection } from "@/components/landing/HeroSection";
import { ProblemSection } from "@/components/landing/ProblemSection";
import { CbtModelSection } from "@/components/landing/CbtModelSection";
import { SafeguardsSection } from "@/components/landing/SafeguardsSection";
import { AgenciesSection } from "@/components/landing/AgenciesSection";
import { FaqSection } from "@/components/landing/FaqSection";
import { PilotCtaSection } from "@/components/landing/PilotCtaSection";
import { Footer } from "@/components/landing/Footer";
import { PilotModal } from "@/components/landing/PilotModal";
import { LoginModal } from "@/components/landing/LoginModal";
import { ClinicalDirectorModal } from "@/components/landing/ClinicalDirectorModal";

export default function Home() {
  const [isPilotModalOpen, setIsPilotModalOpen] = useState(false);
  const [isLoginModalOpen, setIsLoginModalOpen] = useState(false);
  const [isClinicalModalOpen, setIsClinicalModalOpen] = useState(false);

  const handleOpenPilotModal = () => setIsPilotModalOpen(true);
  const handleClosePilotModal = () => setIsPilotModalOpen(false);

  const handleOpenLoginModal = () => setIsLoginModalOpen(true);
  const handleCloseLoginModal = () => setIsLoginModalOpen(false);

  const handleOpenClinicalModal = () => setIsClinicalModalOpen(true);
  const handleCloseClinicalModal = () => setIsClinicalModalOpen(false);

  return (
    <div className="relative min-h-screen bg-[#F8F9FA] text-[#121814] selection:bg-[#1B7339] selection:text-white">
      {/* Sticky Navigation Bar */}
      <Navbar
        onOpenLoginModal={handleOpenLoginModal}
        onOpenPilotModal={handleOpenPilotModal}
      />

      {/* Main Content Sections */}
      <main className="w-full">
        {/* Hero Header Section */}
        <HeroSection onOpenPilotModal={handleOpenPilotModal} />

        {/* 01 — WHY NOW (Problem Section) */}
        <ProblemSection />

        {/* 02 — THE CBT CENTER MODEL (How it works) */}
        <CbtModelSection />

        {/* 03 — CLINICAL SAFEGUARDS */}
        <SafeguardsSection />

        {/* 04 — BUILT FOR NIGERIAN COMMAND STRUCTURES */}
        <AgenciesSection />

        {/* 05 — FREQUENTLY ASKED */}
        <FaqSection />

        {/* 06 — FINAL PILOT CTA */}
        <PilotCtaSection
          onOpenPilotModal={handleOpenPilotModal}
          onOpenClinicalModal={handleOpenClinicalModal}
        />
      </main>

      {/* Footer */}
      <Footer
        onOpenLoginModal={handleOpenLoginModal}
        onOpenPilotModal={handleOpenPilotModal}
      />

      {/* Interactive Modals */}
      <PilotModal isOpen={isPilotModalOpen} onClose={handleClosePilotModal} />
      <LoginModal isOpen={isLoginModalOpen} onClose={handleCloseLoginModal} />
      <ClinicalDirectorModal
        isOpen={isClinicalModalOpen}
        onClose={handleCloseClinicalModal}
      />
    </div>
  );
}
