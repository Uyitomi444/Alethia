"use client";

import React, { useState } from "react";

interface ClinicalDirectorModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function ClinicalDirectorModal({ isOpen, onClose }: ClinicalDirectorModalProps) {
  const [submitted, setSubmitted] = useState(false);
  const [formData, setFormData] = useState({
    contactName: "",
    agencyName: "",
    email: "",
    phone: "",
    topic: "Clinical Governance & Protocol",
    message: "",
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
    <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-rise">
      <div className="bg-white border border-[#e2e5e3] rounded-[3px] max-w-lg w-full p-6 sm:p-8 relative shadow-2xl text-[#121814]">
        <button
          onClick={resetAndClose}
          className="absolute top-4 right-4 text-gray-400 hover:text-gray-700 font-heading text-xl cursor-pointer"
        >
          &times;
        </button>

        {!submitted ? (
          <>
            <div className="flex items-center gap-2 mb-1">
              <span className="w-2 h-2 rounded-full bg-[#1B7339]" />
              <div className="text-[11.5px] font-semibold tracking-[0.14em] text-[#1B7339] uppercase font-heading">
                CLINICAL DIRECTOR CONSULTATION
              </div>
            </div>

            <h3 className="font-heading font-bold text-2xl text-[#121814] mt-1 mb-2">
              Speak to a Clinical Director
            </h3>
            <p className="text-[13.5px] text-[#6a716c] mb-6 leading-relaxed">
              Connect directly with Dr. N. Adekunle (Clinical Lead) or a Senior Psychiatrist at Chorus Technology Limited regarding evaluation protocols and clinical governance.
            </p>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[12px] font-semibold text-[#121814] mb-1">
                    Officer Name &amp; Rank *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. ACP A. Ibrahim"
                    value={formData.contactName}
                    onChange={(e) => setFormData({ ...formData, contactName: e.target.value })}
                    className="w-full text-[13.5px] px-3.5 py-2.5 bg-[#F8F9FA] border border-[#c9cdca] rounded-[2px] focus:outline-none focus:border-[#1B7339]"
                  />
                </div>
                <div>
                  <label className="block text-[12px] font-semibold text-[#121814] mb-1">
                    Agency / Command *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. NPF Lagos Command"
                    value={formData.agencyName}
                    onChange={(e) => setFormData({ ...formData, agencyName: e.target.value })}
                    className="w-full text-[13.5px] px-3.5 py-2.5 bg-[#F8F9FA] border border-[#c9cdca] rounded-[2px] focus:outline-none focus:border-[#1B7339]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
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
              </div>

              <div>
                <label className="block text-[12px] font-semibold text-[#121814] mb-1">
                  Topic of Consultation *
                </label>
                <select
                  value={formData.topic}
                  onChange={(e) => setFormData({ ...formData, topic: e.target.value })}
                  className="w-full text-[13.5px] px-3.5 py-2.5 bg-[#F8F9FA] border border-[#c9cdca] rounded-[2px] focus:outline-none focus:border-[#1B7339]"
                >
                  <option value="Clinical Governance & Protocol">Clinical Governance &amp; Protocol</option>
                  <option value="Custom Agency Evaluation Criteria">Custom Agency Evaluation Criteria</option>
                  <option value="Peer Consultation & Specialist Review">Peer Consultation &amp; Specialist Review</option>
                  <option value="Duty Restriction & Return-to-Duty Scoping">Duty Restriction &amp; Return-to-Duty Scoping</option>
                </select>
              </div>

              <div>
                <label className="block text-[12px] font-semibold text-[#121814] mb-1">
                  Inquiry / Message for Clinical Director
                </label>
                <textarea
                  rows={3}
                  placeholder="Outline your command's clinical inquiry or consultation question..."
                  value={formData.message}
                  onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                  className="w-full text-[13.5px] px-3.5 py-2.5 bg-[#F8F9FA] border border-[#c9cdca] rounded-[2px] focus:outline-none focus:border-[#1B7339] resize-none"
                />
              </div>

              <button
                type="submit"
                className="w-full mt-2 py-3 bg-[#1B7339] hover:bg-[#12562b] text-white font-semibold text-[14px] rounded-[2px] transition-colors cursor-pointer"
              >
                Request Clinical Director Consultation
              </button>
            </form>
          </>
        ) : (
          <div className="py-6 text-center">
            <div className="w-12 h-12 rounded-full bg-[#1B7339]/10 text-[#1B7339] flex items-center justify-center mx-auto text-2xl mb-4 font-bold">
              &check;
            </div>
            <h3 className="font-heading font-bold text-2xl text-[#121814] mb-2">
              Consultation Request Received
            </h3>
            <p className="text-[14px] text-[#6a716c] max-w-sm mx-auto mb-6 leading-relaxed">
              Thank you, <span className="font-semibold text-[#121814]">{formData.contactName}</span>. Dr. N. Adekunle and our senior psychiatric team have received your request regarding <span className="font-semibold text-[#121814]">{formData.topic}</span>. We will reach out within 12 business hours.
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
