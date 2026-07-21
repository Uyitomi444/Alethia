"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";

// ----------------------------------------------------------------------
// DATA TYPES & STRICT MOCKS (No Clinical Fields Allowed)
// ----------------------------------------------------------------------
type DeterminationCategory = "FIT" | "FIT_WITH_MONITORING" | "RESTRICTED" | "UNFIT";

interface Certificate {
  id: string;
  category: DeterminationCategory;
  issueDate: string;
  renewalDate: string;
  functionalLimitations: string | null;
  isAppealEligible: boolean;
}

// Mocking the data payload an officer would receive
const MOCK_CERTIFICATE: Certificate = {
  id: "cert_9942",
  category: "RESTRICTED",
  issueDate: "2026-07-15",
  renewalDate: "2026-08-15",
  functionalLimitations: "Administrative, desk, or inside duties only. Surrender of service weapon to unit armorer required during this period.",
  isAppealEligible: true
};

const MOCK_HISTORY: { id: string, category: DeterminationCategory, issueDate: string, renewalDate: string }[] = [
  { id: "cert_8821", category: "FIT", issueDate: "2025-07-10", renewalDate: "2026-07-10" },
  { id: "cert_7190", category: "FIT", issueDate: "2024-07-12", renewalDate: "2025-07-12" }
];

export default function OfficerDashboard() {
  const [cert] = useState<Certificate>(MOCK_CERTIFICATE);
  const [appealRequested, setAppealRequested] = useState(false);
  const [showCertModal, setShowCertModal] = useState(false);

  // Supportive, non-clinical explanations for each category
  const getCategoryExplanation = (category: DeterminationCategory) => {
    switch (category) {
      case "FIT":
        return "You are fully cleared for all regular duties associated with your role. No limitations apply.";
      case "FIT_WITH_MONITORING":
        return "You are cleared for regular duties, but your agency may provide additional check-ins or supportive monitoring during this period to ensure your continued well-being.";
      case "RESTRICTED":
        return "Your reviewing clinician has temporarily restricted some of your duties to support your well-being. This is a temporary measure designed to give you time away from certain high-stress operational functions while remaining on active duty. Please see the limitations section for exactly what this means for your current assignment.";
      case "UNFIT":
        return "Your reviewing clinician has determined that you require a temporary step away from active duty to focus on your health and well-being. Your agency will process this as medical leave. This is designed to protect both you and the public while you recover.";
      default:
        return "";
    }
  };

  const getStatusDisplay = (category: DeterminationCategory) => {
    switch (category) {
      case "FIT": return { label: "Fully Cleared", color: "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400" };
      case "FIT_WITH_MONITORING": return { label: "Cleared (with routine check-ins)", color: "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400" };
      case "RESTRICTED": return { label: "Temporary Duty Restrictions", color: "bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-500" }; // Using amber instead of harsh red
      case "UNFIT": return { label: "Medical Leave Recommended", color: "bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-400" }; // Purple/neutral instead of red
      default: return { label: "Unknown", color: "bg-gray-100 text-gray-800" };
    }
  };

  const statusDisplay = getStatusDisplay(cert.category);

  // ----------------------------------------------------------------------
  // VIEW: CERTIFICATE MODAL
  // ----------------------------------------------------------------------
  const renderCertificateModal = () => {
    if (!showCertModal) return null;
    return (
      <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4 backdrop-blur-sm animate-in fade-in">
        <div className="bg-white text-black max-w-2xl w-full p-10 rounded shadow-2xl relative">
          <button onClick={() => setShowCertModal(false)} className="absolute top-4 right-4 text-gray-400 hover:text-black">✕</button>
          
          <div className="text-center border-b-2 border-green-800 pb-6 mb-6">
            <Image src="/logo.jpg" alt="Logo" width={60} height={60} className="mx-auto mb-4" />
            <h2 className="text-2xl font-serif font-bold text-green-900 uppercase tracking-widest">Official Determination of Fitness</h2>
            <p className="text-sm text-gray-600 mt-2">Alethia Psychological Certification System</p>
          </div>

          <div className="space-y-6">
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div><span className="text-gray-500 block uppercase text-xs font-bold">Officer Name</span><span className="font-medium text-lg">Oluwaseun Adebayo</span></div>
              <div><span className="text-gray-500 block uppercase text-xs font-bold">Service / Badge</span><span className="font-medium text-lg">NPR-4921</span></div>
            </div>

            <div className="bg-gray-50 p-4 border rounded">
              <span className="text-gray-500 block uppercase text-xs font-bold mb-1">Determination Category</span>
              <span className="font-bold text-xl">{statusDisplay.label}</span>
            </div>

            {cert.functionalLimitations && (
              <div>
                <span className="text-gray-500 block uppercase text-xs font-bold mb-1">Duty Limitations</span>
                <p className="text-gray-800 leading-relaxed font-medium">{cert.functionalLimitations}</p>
              </div>
            )}

            <div className="grid grid-cols-2 gap-4 text-sm border-t pt-6">
              <div><span className="text-gray-500 block uppercase text-xs font-bold">Issue Date</span><span className="font-medium">{cert.issueDate}</span></div>
              <div><span className="text-gray-500 block uppercase text-xs font-bold">Valid Until</span><span className="font-medium">{cert.renewalDate}</span></div>
            </div>
          </div>

          <div className="mt-10 flex justify-end gap-4 print:hidden">
            <button className="px-4 py-2 border rounded hover:bg-gray-50 transition-colors text-sm font-medium">Print PDF</button>
          </div>
        </div>
      </div>
    );
  };

  // ----------------------------------------------------------------------
  // RENDER MAIN
  // ----------------------------------------------------------------------
  return (
    <div className="min-h-screen bg-gray-50 dark:bg-[#0a0a0a] text-foreground font-sans">
      
      {/* HEADER */}
      <header className="bg-white dark:bg-[#111] border-b dark:border-gray-800 h-16 flex items-center justify-between px-6 shadow-sm z-20">
        <Link href="/" className="flex items-center gap-3 hover:opacity-80 transition-opacity">
          <div className="w-8 h-8 rounded flex items-center justify-center overflow-hidden bg-white border">
            <Image src="/logo.jpg" alt="Alethia Logo" width={32} height={32} className="object-cover mix-blend-multiply" />
          </div>
          <span className="font-bold tracking-tight text-[var(--color-brand-charcoal)] dark:text-white">Officer Portal</span>
        </Link>
        <div className="flex items-center gap-4 text-sm font-medium">
          <span className="text-gray-500">Insp. Oluwaseun Adebayo</span>
        </div>
      </header>

      <main className="max-w-4xl mx-auto p-6 pt-10 space-y-8 animate-in fade-in duration-500">
        
        {/* CURRENT STATUS WIDGET-CARD */}
        <section className="bg-white dark:bg-[#111] border border-gray-100 dark:border-gray-800 rounded-2xl p-10 shadow-sm relative overflow-hidden">
          <div className="absolute top-0 left-0 w-full h-2 bg-gray-100 dark:bg-gray-800">
            <div className={`h-full ${statusDisplay.color.split(' ')[0]}`}></div>
          </div>
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 mb-10 pb-8 border-b border-gray-100 dark:border-gray-800">
            <div>
              <h2 className="text-sm font-bold text-gray-500 uppercase tracking-widest mb-3">Official Certification Status</h2>
              <div className={`inline-block px-5 py-3 rounded-lg font-bold text-2xl shadow-sm ${statusDisplay.color}`}>
                {statusDisplay.label}
              </div>
            </div>
            <button 
              onClick={() => setShowCertModal(true)}
              className="text-[var(--color-brand-green)] font-medium border-2 border-[var(--color-brand-green)] px-6 py-3 rounded-lg hover:bg-[var(--color-brand-green)] hover:text-white transition-colors shadow-sm"
            >
              View Official Certificate
            </button>
          </div>

          <div className="space-y-8">
            <div>
              <h3 className="font-semibold text-lg text-foreground mb-3">What this means for your duties</h3>
              <p className="text-gray-600 dark:text-gray-400 leading-relaxed max-w-3xl text-md">
                {getCategoryExplanation(cert.category)}
              </p>
            </div>

            {cert.functionalLimitations && (
              <div className="bg-amber-50 dark:bg-amber-900/10 border border-amber-200 dark:border-amber-900/50 p-6 rounded-xl text-amber-900 dark:text-amber-400 shadow-sm">
                <h4 className="font-bold uppercase text-xs mb-3 tracking-wider flex items-center gap-2">
                  <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><path d="M12 9v4"/><path d="M12 17h.01"/></svg>
                  Required Limitations
                </h4>
                <p className="font-medium text-sm leading-relaxed">{cert.functionalLimitations}</p>
              </div>
            )}
          </div>
        </section>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          
          {/* RENEWAL TIMELINE WIDGET-CARD */}
          <section className="bg-white dark:bg-[#111] border border-gray-100 dark:border-gray-800 rounded-2xl p-8 shadow-sm">
            <h3 className="font-semibold text-lg mb-8 flex items-center gap-3">
              <span className="w-10 h-10 rounded-full bg-blue-50 dark:bg-blue-900/20 text-blue-500 flex items-center justify-center shadow-inner">
                <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
              </span>
              Renewal Timeline
            </h3>
            
            <div className="bg-blue-50 dark:bg-blue-900/10 border border-blue-100 dark:border-blue-900/30 p-6 rounded-xl mb-8 shadow-sm">
              <div className="text-xs text-blue-800 dark:text-blue-400 font-bold uppercase tracking-widest mb-2">Next Reassessment Due</div>
              <div className="text-3xl font-extrabold text-blue-900 dark:text-blue-300">{cert.renewalDate}</div>
              <div className="text-sm text-blue-700 dark:text-blue-400 mt-2 font-medium">in 26 days</div>
            </div>

            <div className="border-t border-gray-100 dark:border-gray-800 pt-8">
              <h4 className="text-xs font-bold text-gray-500 uppercase tracking-widest mb-6">Past History</h4>
              <ul className="space-y-6 text-sm relative border-l-2 border-gray-100 dark:border-gray-800 ml-3 pl-6">
                {MOCK_HISTORY.map((h, i) => (
                  <li key={i} className="relative">
                    <div className="absolute w-4 h-4 bg-gray-200 dark:bg-gray-700 rounded-full -left-[33px] top-0 border-4 border-white dark:border-[#111] shadow-sm"></div>
                    <div className="font-bold text-foreground mb-1">{getStatusDisplay(h.category).label}</div>
                    <div className="text-gray-500 text-xs font-medium">{h.issueDate} &rarr; {h.renewalDate}</div>
                  </li>
                ))}
              </ul>
            </div>
          </section>

          {/* APPEAL WIDGET-CARD */}
          {(cert.category === "RESTRICTED" || cert.category === "UNFIT") && cert.isAppealEligible && (
            <section className="bg-white dark:bg-[#111] border border-gray-100 dark:border-gray-800 rounded-2xl p-8 shadow-sm flex flex-col">
              <h3 className="font-semibold text-lg mb-6 flex items-center gap-3 text-purple-700 dark:text-purple-400">
                <span className="w-10 h-10 rounded-full bg-purple-50 dark:bg-purple-900/20 text-purple-600 flex items-center justify-center shadow-inner">
                  <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><path d="M16 13H8"/><path d="M16 17H8"/><path d="M10 9H8"/></svg>
                </span>
                Request a Second Review
              </h3>
              
              {!appealRequested ? (
                <>
                  <p className="text-sm text-gray-600 dark:text-gray-400 mb-8 leading-relaxed flex-1">
                    If you believe this determination does not accurately reflect your current readiness, you have the right to request an independent second review. 
                    <br/><br/>
                    Your file will be routed to a <strong>different senior clinician</strong> who was not involved in your initial assessment for a fresh evaluation.
                  </p>
                  <button 
                    onClick={() => {
                      alert("Backend Transaction: Certificate locked. IntakeSession routed to unassigned pool. Original psychiatrist excluded.");
                      setAppealRequested(true);
                    }}
                    className="w-full bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-400 font-bold py-4 rounded-xl hover:bg-purple-200 dark:hover:bg-purple-900/50 transition-colors shadow-sm"
                  >
                    Initiate Second Review
                  </button>
                </>
              ) : (
                <div className="bg-purple-50 dark:bg-purple-900/10 border border-purple-200 dark:border-purple-900/50 p-6 rounded-xl flex-1 flex flex-col justify-center items-center text-center shadow-inner">
                  <div className="w-16 h-16 bg-white dark:bg-purple-900/40 text-purple-600 dark:text-purple-400 rounded-full flex items-center justify-center mb-6 shadow-sm">
                    <svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
                  </div>
                  <h4 className="font-bold text-lg text-purple-900 dark:text-purple-300 mb-3">Review Requested</h4>
                  <p className="text-sm text-purple-800 dark:text-purple-400 leading-relaxed max-w-xs">
                    Your file is now in the queue for a different clinician to review. You will receive an updated determination within <strong>5 business days</strong>.
                  </p>
                </div>
              )}
            </section>
          )}

        </div>
      </main>

      {/* FLOATING NOTIFICATION CARD (Section 4) */}
      <div className="fixed bottom-6 right-6 max-w-sm animate-in slide-in-from-right-8 fade-in duration-700 z-50">
        <div className="bg-white dark:bg-[#1a1a1a] p-4 rounded-xl shadow-lg border border-gray-100 dark:border-gray-800 flex items-start gap-4">
          <div className="w-10 h-10 rounded-full bg-blue-50 dark:bg-blue-900/30 flex items-center justify-center text-blue-600 shrink-0 shadow-inner">
            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/></svg>
          </div>
          <div className="flex-1">
            <h4 className="font-bold text-sm text-foreground mb-1">Renewal Due Soon</h4>
            <p className="text-xs text-gray-500 leading-relaxed">Your certification expires in 26 days. Please schedule your intake self-assessment when ready.</p>
          </div>
          <button className="text-gray-400 hover:text-foreground shrink-0 p-1">✕</button>
        </div>
      </div>

      {renderCertificateModal()}
    </div>
  );
}
