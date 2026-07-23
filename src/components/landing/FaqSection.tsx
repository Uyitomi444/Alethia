"use client";

import React, { useState } from "react";

const faqs = [
  {
    question: "Do officers take assessments on their phones?",
    answer:
      "No. Alethia is built exclusively on a proctored CBT-center model. Officers report to a verified center and complete assessment on a secured desktop workstation under continuous supervision — never on a personal mobile device.",
  },
  {
    question: "Who issues the final fitness-for-duty determination?",
    answer:
      "A licensed psychiatrist. The platform structures and flags results, but no verdict is automated. A qualified clinician reviews and certifies every outcome.",
  },
  {
    question: "What happens if an officer is flagged as unfit?",
    answer:
      "A flag triggers a clinical review and referral pathway — an escalation, never an automatic sanction. The intent is early support and defensible process, not punishment.",
  },
  {
    question: "How is sensitive clinical data protected?",
    answer:
      "Alethia is designed for compliance with the Nigeria Data Protection Act (NDPA). Data is encrypted, access-controlled and retained under clinical governance with a full audit trail.",
  },
  {
    question: "Which agencies can run a pilot?",
    answer:
      "Armed and private security bodies — including police, civil defence and ALPSPN-member firms. We scope a proctored cohort at a CBT center in your state as the starting point.",
  },
];

export function FaqSection() {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  const toggle = (i: number) => {
    setOpenIndex(openIndex === i ? null : i);
  };

  return (
    <section id="faq" className="max-w-[900px] mx-auto px-6 sm:px-8 py-20 lg:py-24">
      <div className="text-[12px] font-semibold tracking-[0.18em] text-[#1B7339] uppercase">
        05 &mdash; FREQUENTLY ASKED
      </div>
      <h2 className="font-heading font-bold text-3xl sm:text-[40px] leading-[1.1] tracking-[-0.015em] mt-4 mb-11 text-[#121814]">
        Questions from command staff
      </h2>

      <div className="border-t border-[#e2e5e3]">
        {faqs.map((f, i) => {
          const isOpen = openIndex === i;
          return (
            <div key={i} className="border-b border-[#e2e5e3]">
              <button
                onClick={() => toggle(i)}
                className="w-full bg-none border-none cursor-pointer text-left py-6 flex justify-between items-center gap-6 font-inherit"
              >
                <span className="font-heading font-semibold text-base sm:text-[18px] text-[#121814]">
                  {f.question}
                </span>
                <span className="font-heading text-2xl text-[#1B7339] shrink-0 leading-none select-none">
                  {isOpen ? "\u2212" : "+"}
                </span>
              </button>

              <div
                className={`overflow-hidden transition-all duration-300 ease-in-out ${
                  isOpen ? "max-h-[400px] opacity-100 pb-6.5" : "max-h-0 opacity-0 pb-0"
                }`}
              >
                <p className="text-[15.5px] leading-[1.7] text-[#4a514c] max-w-[760px] m-0">
                  {f.answer}
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
