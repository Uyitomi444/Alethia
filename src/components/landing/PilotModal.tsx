"use client";

import React, { useState } from "react";

interface PilotModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function PilotModal({ isOpen, onClose }: PilotModalProps) {
  const [submitted, setSubmitted] = useState(false);
  const [formData, setFormData] = useState({
    agencyName: "",
    contactName: "",
    email: "",
    phone: "",
    state: "Lagos",
    cohortSize: "50-200",
  });

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
  };

  const resetAndClose = () => {
    setSubmitted(false);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-rise">
      <div className="bg-white border border-[#e2e5e3] rounded-[3px] max-w-lg w-full p-6 sm:p-8 relative shadow-2xl">
        <button
          onClick={resetAndClose}
          className="absolute top-4 right-4 text-gray-400 hover:text-gray-700 font-heading text-xl cursor-pointer"
        >
          &times;
        </button>

        {!submitted ? (
          <>
            <div className="text-[11.5px] font-semibold tracking-[0.14em] text-[#1B7339] uppercase">
              AGENCY PILOT INITIATION
            </div>
            <h3 className="font-heading font-bold text-2xl text-[#121814] mt-1 mb-2">
              Schedule an Agency Pilot
            </h3>
            <p className="text-[13.5px] text-[#6a716c] mb-6">
              Scope a proctored psychiatric assessment cohort at a verified CBT center in your state.
            </p>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-[12px] font-semibold text-[#121814] mb-1">
                  Agency / Organization Name *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g., Nigeria Police Force (Command HQ)"
                  value={formData.agencyName}
                  onChange={(e) => setFormData({ ...formData, agencyName: e.target.value })}
                  className="w-full text-[13.5px] px-3.5 py-2.5 bg-[#F8F9FA] border border-[#c9cdca] rounded-[2px] focus:outline-none focus:border-[#1B7339]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[12px] font-semibold text-[#121814] mb-1">
                    Contact Officer & Rank *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g., ACP A. Ibrahim"
                    value={formData.contactName}
                    onChange={(e) => setFormData({ ...formData, contactName: e.target.value })}
                    className="w-full text-[13.5px] px-3.5 py-2.5 bg-[#F8F9FA] border border-[#c9cdca] rounded-[2px] focus:outline-none focus:border-[#1B7339]"
                  />
                </div>
                <div>
                  <label className="block text-[12px] font-semibold text-[#121814] mb-1">
                    Official Email *
                  </label>
                  <input
                    type="email"
                    required
                    placeholder="officer@agency.gov.ng"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    className="w-full text-[13.5px] px-3.5 py-2.5 bg-[#F8F9FA] border border-[#c9cdca] rounded-[2px] focus:outline-none focus:border-[#1B7339]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[12px] font-semibold text-[#121814] mb-1">
                    Phone / WhatsApp *
                  </label>
                  <input
                    type="tel"
                    required
                    placeholder="+234 800 000 0000"
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    className="w-full text-[13.5px] px-3.5 py-2.5 bg-[#F8F9FA] border border-[#c9cdca] rounded-[2px] focus:outline-none focus:border-[#1B7339]"
                  />
                </div>
                <div>
                  <label className="block text-[12px] font-semibold text-[#121814] mb-1">
                    State Location *
                  </label>
                  <select
                    value={formData.state}
                    onChange={(e) => setFormData({ ...formData, state: e.target.value })}
                    className="w-full text-[13.5px] px-3.5 py-2.5 bg-[#F8F9FA] border border-[#c9cdca] rounded-[2px] focus:outline-none focus:border-[#1B7339]"
                  >
                    <option value="Lagos">Lagos State</option>
                    <option value="FCT Abuja">FCT Abuja</option>
                    <option value="Rivers">Rivers State</option>
                    <option value="Kano">Kano State</option>
                    <option value="Oyo">Oyo State</option>
                    <option value="Kaduna">Kaduna State</option>
                    <option value="Edo">Edo State</option>
                    <option value="Enugu">Enugu State</option>
                    <option value="Other">Other State</option>
                  </select>
                </div>
              </div>

              <button
                type="submit"
                className="w-full mt-2 py-3 bg-[#1B7339] hover:bg-[#12562b] text-white font-semibold text-[14px] rounded-[2px] transition-colors cursor-pointer"
              >
                Submit Pilot Request
              </button>
            </form>
          </>
        ) : (
          <div className="py-6 text-center">
            <div className="w-12 h-12 rounded-full bg-[#1B7339]/10 text-[#1B7339] flex items-center justify-center mx-auto text-2xl mb-4 font-bold">
              &check;
            </div>
            <h3 className="font-heading font-bold text-2xl text-[#121814] mb-2">
              Pilot Request Submitted
            </h3>
            <p className="text-[14px] text-[#6a716c] max-w-sm mx-auto mb-6 leading-relaxed">
              Thank you, <span className="font-semibold text-[#121814]">{formData.contactName}</span>. A Clinical Director from Chorus Technology Limited will contact your command within 24 business hours to scope your CBT center cohort.
            </p>
            <button
              onClick={resetAndClose}
              className="px-6 py-2.5 bg-[#121814] text-white font-semibold text-[13px] rounded-[2px] hover:bg-black transition-colors cursor-pointer"
            >
              Close
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
