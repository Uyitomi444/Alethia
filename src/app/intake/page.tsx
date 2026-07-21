"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";

// ----------------------------------------------------------------------
// DATA TYPES & PLACEHOLDERS
// ----------------------------------------------------------------------

type Step = 1 | 2 | 3 | 4 | 5 | 6;

const TOPIC_HEADERS = [
  "Current Stressors (Operational & Personal)",
  "Sleep, Appetite, & Energy Patterns",
  "Substance Use",
  "Mood, Irritability, & Anger Patterns",
  "Social Support Context",
  "Duty-Relevant Trauma Exposure",
  "Insight into Functioning",
  "History (Violence, Discipline, Treatment)",
];

// GUARDRAIL: These are EXPLICITLY PLACEHOLDER items. 
// Do NOT treat this content as real validated clinical material.
const PLACEHOLDER_QUESTIONS = [
  {
    id: "q1",
    type: "boolean",
    text: "I have been getting a full, restful night's sleep over the past month.",
  },
  {
    id: "q2",
    type: "boolean",
    text: "I have felt comfortable talking to a colleague or supervisor about work stress recently.",
  },
  {
    id: "q3",
    type: "forced_choice",
    options: [
      "A: I am able to disconnect and recover quickly after a highly stressful shift.",
      "B: I find myself constantly replaying stressful shifts in my head after I go home.",
    ],
  },
  {
    id: "q4",
    type: "likert_5",
    text: "When things feel overwhelming at work, I have a healthy way to blow off steam or someone I can talk to.",
  },
];

const MOCK_OFFICER_PROFILE = {
  fullName: "Oluwaseun Adebayo",
  badgeNumber: "NPR-4921",
  rank: "Inspector",
  unitCommand: "Rapid Response Squad (RRS)",
  agency: "Nigeria Police Force",
};

// ----------------------------------------------------------------------
// MAIN WIZARD COMPONENT
// ----------------------------------------------------------------------

export default function OfficerIntakePortal() {
  const [step, setStep] = useState<Step>(1);
  const [isOffline, setIsOffline] = useState(false);

  // Form State
  const [consentAcknowledged, setConsentAcknowledged] = useState(false);
  const [profileNotes, setProfileNotes] = useState("");
  const [selfReportAnswers, setSelfReportAnswers] = useState<Record<string, any>>({});
  const [preInterviewNotes, setPreInterviewNotes] = useState<Record<string, string>>({});

  // Offline / Save & Resume (Local Storage Stub)
  useEffect(() => {
    const handleOnline = () => setIsOffline(false);
    const handleOffline = () => setIsOffline(true);
    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleNext = () => setStep((s) => (s + 1) as Step);
  const handlePrev = () => setStep((s) => (s - 1) as Step);

  const handleSubmit = async () => {
    setIsSubmitting(true);
    try {
      const res = await fetch("/api/intake", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          selfReportAnswers,
          preInterviewNotes
        })
      });

      const responseData = await res.json();
      
      if (!res.ok) {
        throw new Error(responseData.error || "Failed to submit intake.");
      }

      // Success, move to final screen
      setStep(6);
    } catch (err: any) {
      console.error(err);
      alert("Submission failed: " + err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  // ----------------------------------------------------------------------
  // STEP 1: WELCOME & CONSENT
  // ----------------------------------------------------------------------
  const renderStep1 = () => (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <h2 className="text-2xl font-bold text-foreground">Welcome & Informed Consent</h2>
      <div className="bg-gray-50 dark:bg-[#1a1a1a] p-6 rounded-lg border border-gray-200 dark:border-gray-800 text-sm space-y-4 max-h-[400px] overflow-y-auto">
        <p><strong>Purpose of Evaluation:</strong> This is a fitness-for-duty psychiatric evaluation requested by your agency.</p>
        <p><strong>Limits of Confidentiality:</strong> Your detailed clinical answers are reviewed strictly by the licensed psychiatrist. Only the final determination category (Fit, Restricted, etc.) and specific functional limitations are shared with your agency command. Your full transcript is NOT shared with your agency.</p>
        <p><strong>Outcomes:</strong> The evaluation will result in a determination category that may impact your duty status and firearm authorization. You have the right to appeal RESTRICTED or UNFIT determinations.</p>
        <p className="font-semibold text-red-600 dark:text-red-400">Important: This is an occupational evaluation, not a doctor-patient treatment relationship.</p>
      </div>
      <label className="flex items-center gap-3 p-4 border rounded-lg cursor-pointer hover:bg-gray-50 dark:hover:bg-[#1a1a1a] transition-colors">
        <input
          type="checkbox"
          className="w-5 h-5 accent-[var(--color-brand-green)]"
          checked={consentAcknowledged}
          onChange={(e) => setConsentAcknowledged(e.target.checked)}
        />
        <span className="font-medium text-foreground">I understand and agree to proceed.</span>
      </label>
      <div className="flex justify-end pt-4">
        <button
          onClick={handleNext}
          disabled={!consentAcknowledged}
          className="bg-[var(--color-brand-green)] text-white px-8 py-3 rounded-full font-medium disabled:opacity-50 transition-all hover:scale-105 active:scale-95"
        >
          Continue
        </button>
      </div>
    </div>
  );

  // ----------------------------------------------------------------------
  // STEP 2: CONFIRM YOUR DETAILS
  // ----------------------------------------------------------------------
  const renderStep2 = () => (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <h2 className="text-2xl font-bold text-foreground">Confirm Your Details</h2>
      <p className="text-gray-600 dark:text-gray-400">Please review your official agency record. You cannot edit these directly, but you may flag errors for administrative review.</p>
      
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-gray-50 dark:bg-[#1a1a1a] p-6 rounded-lg">
        <div>
          <span className="block text-xs uppercase tracking-wider text-gray-500">Full Name</span>
          <span className="font-medium">{MOCK_OFFICER_PROFILE.fullName}</span>
        </div>
        <div>
          <span className="block text-xs uppercase tracking-wider text-gray-500">Badge / Service No.</span>
          <span className="font-medium">{MOCK_OFFICER_PROFILE.badgeNumber}</span>
        </div>
        <div>
          <span className="block text-xs uppercase tracking-wider text-gray-500">Rank</span>
          <span className="font-medium">{MOCK_OFFICER_PROFILE.rank}</span>
        </div>
        <div>
          <span className="block text-xs uppercase tracking-wider text-gray-500">Unit / Command</span>
          <span className="font-medium">{MOCK_OFFICER_PROFILE.unitCommand}</span>
        </div>
        <div className="sm:col-span-2">
          <span className="block text-xs uppercase tracking-wider text-gray-500">Agency</span>
          <span className="font-medium">{MOCK_OFFICER_PROFILE.agency}</span>
        </div>
      </div>

      <div className="space-y-2">
        <label className="block font-medium text-sm">Flag out-of-date information (Optional)</label>
        <textarea
          className="w-full border dark:border-gray-700 bg-white dark:bg-black rounded-lg p-3 text-sm focus:ring-2 focus:ring-[var(--color-brand-green)] outline-none"
          rows={3}
          placeholder="e.g., I was transferred to a new unit last week..."
          value={profileNotes}
          onChange={(e) => setProfileNotes(e.target.value)}
        />
      </div>

      <div className="flex justify-between pt-4">
        <button onClick={handlePrev} className="px-6 py-3 font-medium text-gray-500 hover:text-foreground">Back</button>
        <button onClick={handleNext} className="bg-[var(--color-brand-green)] text-white px-8 py-3 rounded-full font-medium transition-all hover:scale-105 active:scale-95">Confirm & Continue</button>
      </div>
    </div>
  );

  // ----------------------------------------------------------------------
  // STEP 3: SELF-REPORT QUESTIONNAIRE
  // ----------------------------------------------------------------------
  const renderStep3 = () => (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div>
        <h2 className="text-2xl font-bold text-foreground mb-2">Self-Report Questionnaire</h2>
        <p className="text-gray-600 dark:text-gray-400">Please answer the following items honestly. There are no right or wrong answers.</p>
      </div>

      <div className="space-y-10">
        {PLACEHOLDER_QUESTIONS.map((q) => (
          <div key={q.id} className="space-y-4">
            {q.type !== "forced_choice" && <p className="font-medium">{q.text}</p>}
            
            {/* BOOLEAN */}
            {q.type === "boolean" && (
              <div className="flex gap-4">
                <button
                  onClick={() => setSelfReportAnswers({ ...selfReportAnswers, [q.id]: true })}
                  className={`flex-1 py-3 border rounded-lg font-medium transition-colors ${selfReportAnswers[q.id] === true ? "bg-[var(--color-brand-green)] text-white border-[var(--color-brand-green)]" : "hover:bg-gray-50 dark:hover:bg-[#1a1a1a]"}`}
                >
                  True
                </button>
                <button
                  onClick={() => setSelfReportAnswers({ ...selfReportAnswers, [q.id]: false })}
                  className={`flex-1 py-3 border rounded-lg font-medium transition-colors ${selfReportAnswers[q.id] === false ? "bg-[var(--color-brand-green)] text-white border-[var(--color-brand-green)]" : "hover:bg-gray-50 dark:hover:bg-[#1a1a1a]"}`}
                >
                  False
                </button>
              </div>
            )}

            {/* FORCED CHOICE */}
            {q.type === "forced_choice" && q.options && (
              <div className="space-y-3">
                <p className="font-medium text-sm text-gray-500 uppercase">Pick the statement that best describes you:</p>
                {q.options.map((opt, idx) => (
                  <button
                    key={idx}
                    onClick={() => setSelfReportAnswers({ ...selfReportAnswers, [q.id]: idx })}
                    className={`w-full text-left p-4 border rounded-lg font-medium transition-colors ${selfReportAnswers[q.id] === idx ? "bg-[var(--color-brand-green)] text-white border-[var(--color-brand-green)]" : "hover:bg-gray-50 dark:hover:bg-[#1a1a1a]"}`}
                  >
                    {opt}
                  </button>
                ))}
              </div>
            )}

            {/* LIKERT 5 */}
            {q.type === "likert_5" && (
              <div className="flex flex-col sm:flex-row gap-2 justify-between">
                {["Strongly Disagree", "Disagree", "Neutral", "Agree", "Strongly Agree"].map((label, idx) => (
                  <button
                    key={idx}
                    onClick={() => setSelfReportAnswers({ ...selfReportAnswers, [q.id]: idx })}
                    className={`flex-1 py-3 px-2 border rounded-lg text-sm text-center font-medium transition-colors ${selfReportAnswers[q.id] === idx ? "bg-[var(--color-brand-green)] text-white border-[var(--color-brand-green)]" : "hover:bg-gray-50 dark:hover:bg-[#1a1a1a]"}`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>

      <div className="flex justify-between pt-8 border-t dark:border-gray-800">
        <button onClick={handlePrev} className="px-6 py-3 font-medium text-gray-500 hover:text-foreground">Back</button>
        <button onClick={handleNext} className="bg-[var(--color-brand-green)] text-white px-8 py-3 rounded-full font-medium transition-all hover:scale-105 active:scale-95">Continue</button>
      </div>
    </div>
  );

  // ----------------------------------------------------------------------
  // STEP 4: STRUCTURED INTERVIEW (Pre-Notes)
  // ----------------------------------------------------------------------
  const renderStep4 = () => (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div>
        <h2 className="text-2xl font-bold text-foreground mb-2">Guided Reflection</h2>
        <p className="text-gray-600 dark:text-gray-400">Before your live session with the psychiatrist, you may optionally provide brief notes on these specific topic areas.</p>
        <div className="mt-3 inline-flex items-start gap-2 bg-blue-50 dark:bg-blue-900/20 text-blue-800 dark:text-blue-300 p-3 rounded-md text-sm">
          <svg className="w-5 h-5 shrink-0 mt-0.5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
          <p><strong>Why do we ask this?</strong> The AI uses these notes to organize your file for the psychiatrist so they can focus on what matters during your session. This is strictly confidential.</p>
        </div>
      </div>

      <div className="space-y-8">
        {TOPIC_HEADERS.map((topic, idx) => (
          <div key={idx} className="space-y-2">
            <label className="block font-semibold text-foreground">{topic}</label>
            <div className="relative">
              <textarea
                className="w-full border dark:border-gray-700 bg-gray-50 dark:bg-[#111] rounded-lg p-3 text-sm focus:ring-2 focus:ring-[var(--color-brand-green)] outline-none"
                rows={2}
                placeholder="Optional notes..."
                value={preInterviewNotes[topic] || ""}
                onChange={(e) => setPreInterviewNotes({ ...preInterviewNotes, [topic]: e.target.value })}
              />
              <button className="absolute bottom-3 right-3 text-gray-400 hover:text-[var(--color-brand-green)]" title="Voice to text (Simulated)">
                <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" x2="12" y1="19" y2="22"/></svg>
              </button>
            </div>
          </div>
        ))}
      </div>

      <div className="flex justify-between pt-8 border-t dark:border-gray-800">
        <button onClick={handlePrev} className="px-6 py-3 font-medium text-gray-500 hover:text-foreground">Back</button>
        <button onClick={handleNext} className="bg-[var(--color-brand-green)] text-white px-8 py-3 rounded-full font-medium transition-all hover:scale-105 active:scale-95">Review Submission</button>
      </div>
    </div>
  );

  // ----------------------------------------------------------------------
  // STEP 5: REVIEW & SUBMIT
  // ----------------------------------------------------------------------
  const renderStep5 = () => (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <h2 className="text-2xl font-bold text-foreground">Review & Submit</h2>
      <p className="text-gray-600 dark:text-gray-400">Please confirm that you have completed all sections. Your actual responses are hidden for privacy.</p>
      
      <div className="bg-gray-50 dark:bg-[#1a1a1a] border dark:border-gray-800 rounded-lg divide-y dark:divide-gray-800">
        <div className="p-4 flex justify-between items-center">
          <span className="font-medium">1. Informed Consent</span>
          <span className="text-[var(--color-brand-green)] flex items-center gap-1">
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
            Acknowledged
          </span>
        </div>
        <div className="p-4 flex justify-between items-center">
          <span className="font-medium">2. Profile Confirmation</span>
          <span className="text-[var(--color-brand-green)] flex items-center gap-1">
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
            Completed
          </span>
        </div>
        <div className="p-4 flex justify-between items-center">
          <span className="font-medium">3. Self-Report Questionnaire</span>
          <span className="text-[var(--color-brand-green)] flex items-center gap-1">
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
            {Object.keys(selfReportAnswers).length} / {PLACEHOLDER_QUESTIONS.length} Answered
          </span>
        </div>
        <div className="p-4 flex justify-between items-center">
          <span className="font-medium">4. Guided Reflection</span>
          <span className="text-gray-500 text-sm">
            {Object.values(preInterviewNotes).filter(Boolean).length} Notes Provided
          </span>
        </div>
      </div>

      <div className="flex justify-between pt-8">
        <button onClick={handlePrev} className="px-6 py-3 font-medium text-gray-500 hover:text-foreground disabled:opacity-50" disabled={isSubmitting}>Back</button>
        <button 
          onClick={handleSubmit} 
          disabled={isSubmitting}
          className="bg-[var(--color-brand-charcoal)] text-white px-8 py-3 rounded-full font-medium transition-all hover:bg-black dark:hover:bg-gray-800 hover:scale-105 active:scale-95 disabled:opacity-70 disabled:hover:scale-100 flex items-center gap-2"
        >
          {isSubmitting ? (
            <>
              <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg>
              Processing via AI Service...
            </>
          ) : "Submit for Review"}
        </button>
      </div>
    </div>
  );

  // ----------------------------------------------------------------------
  // STEP 6: SUCCESS
  // ----------------------------------------------------------------------
  const renderStep6 = () => (
    <div className="text-center space-y-6 animate-in zoom-in-95 duration-500 py-12">
      <div className="w-20 h-20 bg-[var(--color-brand-green)] text-white rounded-full flex items-center justify-center mx-auto shadow-lg">
        <svg xmlns="http://www.w3.org/2000/svg" width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
      </div>
      <h2 className="text-3xl font-bold text-foreground">Submission Complete</h2>
      <p className="text-gray-600 dark:text-gray-400 max-w-md mx-auto">
        Your intake has been securely saved and encrypted. 
      </p>
      <div className="bg-gray-50 dark:bg-[#1a1a1a] p-6 rounded-lg text-left max-w-md mx-auto text-sm space-y-3">
        <h3 className="font-bold border-b pb-2 dark:border-gray-800">What happens next?</h3>
        <p>1. The reviewing psychiatrist will receive your structured transcript.</p>
        <p>2. You will be scheduled for a live interview to complete the assessment.</p>
        <p>3. Following the interview, your agency command will be notified of the final fitness determination category.</p>
      </div>
      <div className="pt-8">
        <Link href="/" className="text-[var(--color-brand-green)] font-medium hover:underline">
          Return to Home
        </Link>
      </div>
    </div>
  );

  // ----------------------------------------------------------------------
  // RENDER
  // ----------------------------------------------------------------------
  return (
    <div className="min-h-screen bg-white dark:bg-black text-foreground selection:bg-[var(--color-brand-green)] selection:text-white pb-20">
      {/* Header & Progress */}
      <header className="border-b dark:border-gray-800 sticky top-0 bg-white/80 dark:bg-black/80 backdrop-blur-md z-10">
        <div className="max-w-3xl mx-auto px-6 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-3 hover:opacity-80 transition-opacity">
            <div className="w-8 h-8 rounded flex items-center justify-center overflow-hidden bg-white">
              <Image src="/logo.jpg" alt="Alethia Logo" width={32} height={32} className="object-cover mix-blend-multiply" />
            </div>
            <span className="font-bold tracking-tight">Alethia Intake</span>
          </Link>
          
          {/* Offline Indicator */}
          {isOffline && (
            <span className="text-xs font-medium px-2 py-1 bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-500 rounded flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-yellow-500 animate-pulse"></span>
              Offline (Saving Locally)
            </span>
          )}

          {step < 6 && (
            <div className="text-sm font-medium text-gray-500">
              Step {step} of 5: {
                step === 1 ? "Informed Consent" :
                step === 2 ? "Profile Confirmation" :
                step === 3 ? "Questionnaire" :
                step === 4 ? "Guided Reflection" : "Review"
              }
            </div>
          )}
        </div>
        {/* Progress Bar */}
        {step < 6 && (
          <div className="h-1 bg-gray-100 dark:bg-gray-800 w-full">
            <div 
              className="h-full bg-[var(--color-brand-green)] transition-all duration-500 ease-out"
              style={{ width: `${(step / 5) * 100}%` }}
            />
          </div>
        )}
      </header>

      {/* Main Content Form */}
      <main className="max-w-3xl mx-auto px-6 pt-12">
        {step === 1 && renderStep1()}
        {step === 2 && renderStep2()}
        {step === 3 && renderStep3()}
        {step === 4 && renderStep4()}
        {step === 5 && renderStep5()}
        {step === 6 && renderStep6()}
      </main>
    </div>
  );
}
