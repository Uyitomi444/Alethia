"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";

// ----------------------------------------------------------------------
// DATA TYPES
// ----------------------------------------------------------------------
type PriorityTier = "URGENT" | "ELEVATED" | "ROUTINE";

interface Case {
  id: string;
  officerName: string;
  badgeNumber: string;
  unitCommand: string;
  submissionDate: string;
  priorityTier: PriorityTier;
  aiSummary: any;
  isAppeal?: boolean;
}

const TOPIC_HEADERS = [
  "Current Stressors (Operational & Personal)",
  "Sleep, Appetite, & Energy Patterns",
  "Substance Use",
  "Mood, Irritability, & Anger Patterns",
];

const AI_DOMAINS = [
  "Emotional Stability / Stress Reactivity",
  "Impulse Control",
  "Judgment / Decision-Making",
];

// SLA TARGETS (In Days)
const SLA_TARGETS = {
  URGENT: 2,
  ELEVATED: 5,
  ROUTINE: 14,
};

// ----------------------------------------------------------------------
// MAIN COMPONENT
// ----------------------------------------------------------------------

function getPriorityColor(tier: string) {
  switch (tier) {
    case 'URGENT': return 'bg-red-500/10 text-red-500 border-red-500/20';
    case 'ELEVATED': return 'bg-orange-500/10 text-orange-500 border-orange-500/20';
    default: return 'bg-gray-500/10 text-gray-500 border-gray-500/20';
  }
}

export default function PsychiatristDashboard() {
  const [queue, setQueue] = useState<Case[]>([]);
  const [isLoadingQueue, setIsLoadingQueue] = useState(true);
  const [selectedCase, setSelectedCase] = useState<Case | null>(null);
  const [isClinicalLead, setIsClinicalLead] = useState(false); // Mock role toggle

  // Fetch the real queue from the database
  useEffect(() => {
    async function fetchQueue() {
      try {
        const res = await fetch('/api/psychiatrist/queue');
        if (res.ok) {
          const data = await res.json();
          setQueue(data.queue || []);
        }
      } catch (err) {
        console.error("Failed to fetch queue", err);
      } finally {
        setIsLoadingQueue(false);
      }
    }
    fetchQueue();
  }, []);

  // Form State
  const [determination, setDetermination] = useState<string>("");
  const [functionalLimitations, setFunctionalLimitations] = useState("");
  const [generalBasis, setGeneralBasis] = useState("");
  const [overrideReason, setOverrideReason] = useState("");

  // Modals
  const [showConsultModal, setShowConsultModal] = useState(false);
  const [consultNote, setConsultNote] = useState("");

  const [showReassignModal, setShowReassignModal] = useState(false);
  const [reassignTarget, setReassignTarget] = useState("");
  const [reassignCaseId, setReassignCaseId] = useState<string | null>(null);

  // View Toggle
  const [activeTab, setActiveTab] = useState<"QUEUE" | "ANALYTICS">("QUEUE");

  // In a real app we'd filter by assignedTo, but for the prototype we show all fetched
  const visibleQueue = queue;

  // Workload calcs (mocked based on actual queue for prototype)
  const myCases = queue;
  const pastSLACount = 0; // Simplified for prototype
  const avgTurnaround = 4.2; // Mock

  const handleSelectCase = (c: Case) => {
    setSelectedCase(c);
    setDetermination("");
    setFunctionalLimitations("");
    setGeneralBasis("");
    setOverrideReason("");
  };

  const isOverrideRequired = () => {
    if (!selectedCase || !determination) return false;
    if ((selectedCase.priorityTier === "URGENT" || selectedCase.priorityTier === "ELEVATED") &&
        (determination === "Fit" || determination === "Fit with Monitoring")) {
      return true;
    }
    return false;
  };

  // ----------------------------------------------------------------------
  // VIEW: QUEUE & WIDGETS
  // ----------------------------------------------------------------------
  const renderDashboardHome = () => (
    <div className="max-w-7xl mx-auto p-8 space-y-8 animate-in fade-in">
      
      {/* SLA & WORKLOAD WIDGET */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-[#111] border dark:border-gray-800 p-5 rounded-lg shadow-sm">
          <div className="text-gray-500 text-xs font-bold uppercase tracking-wider mb-1">My Pending Cases</div>
          <div className="text-3xl font-bold">{myCases.length}</div>
        </div>
        <div className="bg-white dark:bg-[#111] border dark:border-gray-800 p-5 rounded-lg shadow-sm">
          <div className="text-gray-500 text-xs font-bold uppercase tracking-wider mb-1">Avg Turnaround</div>
          <div className="text-3xl font-bold">{avgTurnaround} <span className="text-lg text-gray-400 font-normal">days</span></div>
        </div>
        <div className={`p-5 rounded-lg shadow-sm border ${pastSLACount > 0 ? "bg-red-50 dark:bg-red-900/10 border-red-200 dark:border-red-900/50" : "bg-white dark:bg-[#111] border-gray-200 dark:border-gray-800"}`}>
          <div className={`text-xs font-bold uppercase tracking-wider mb-1 ${pastSLACount > 0 ? "text-red-800 dark:text-red-400" : "text-gray-500"}`}>Past SLA Target</div>
          <div className={`text-3xl font-bold ${pastSLACount > 0 ? "text-red-600 dark:text-red-500" : "text-foreground"}`}>{pastSLACount}</div>
        </div>
        {isClinicalLead && (
          <div className="bg-purple-50 dark:bg-purple-900/10 border border-purple-200 dark:border-purple-900/50 p-5 rounded-lg shadow-sm flex flex-col justify-center items-center text-center">
            <div className="text-purple-800 dark:text-purple-400 text-xs font-bold uppercase tracking-wider mb-1">Team Overview</div>
            <button onClick={() => setActiveTab("ANALYTICS")} className="text-sm font-medium hover:underline text-purple-700 dark:text-purple-300">View Calibration Analytics</button>
          </div>
        )}
      </div>

      <div className="flex justify-between items-end border-b dark:border-gray-800 pb-4 mt-8">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">{isClinicalLead ? "Team Case Queue" : "My Case Queue"}</h1>
        </div>
        <div className="flex gap-4">
          {isClinicalLead && (
            <button className="text-sm border dark:border-gray-700 bg-white dark:bg-black rounded px-3 py-2 font-medium" onClick={() => {setReassignCaseId("ALL"); setShowReassignModal(true);}}>
              Bulk Reassign...
            </button>
          )}
          <select className="border dark:border-gray-700 bg-white dark:bg-black rounded px-3 py-2 text-sm outline-none">
            <option>All Tiers</option>
            <option>Urgent Only</option>
          </select>
        </div>
      </div>

      <div className="bg-white dark:bg-[#111] border dark:border-gray-800 rounded-lg overflow-hidden shadow-sm">
        <table className="w-full text-left text-sm">
          <thead className="bg-gray-50 dark:bg-[#1a1a1a] text-gray-500 border-b dark:border-gray-800 uppercase tracking-wider text-xs">
            <tr>
              <th className="p-4 font-medium">Officer</th>
              <th className="p-4 font-medium">Priority Tier</th>
              <th className="p-4 font-medium">Days Waiting</th>
              {isClinicalLead && <th className="p-4 font-medium">Assigned To</th>}
              <th className="p-4 font-medium">Status</th>
              <th className="p-4 font-medium text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y dark:divide-gray-800">
            {isLoadingQueue ? (
              <tr><td colSpan={5} className="p-8 text-center text-gray-500 animate-pulse">Loading secure queue...</td></tr>
            ) : visibleQueue.length === 0 ? (
              <tr><td colSpan={5} className="p-8 text-center text-gray-500">No pending assessments in queue.</td></tr>
            ) : visibleQueue.map((c) => (
              <tr key={c.id} className="hover:bg-gray-50 dark:hover:bg-[#1a1a1a] transition-colors">
                <td className="p-4">
                  <div className="font-bold text-foreground">{c.officerName}</div>
                  <div className="text-xs text-gray-500">{c.badgeNumber} • {c.unitCommand}</div>
                </td>
                <td className="p-4">
                  <span 
                    title={
                      c.priorityTier === 'URGENT' ? 'AI detected high-risk factors requiring immediate review.' :
                      c.priorityTier === 'ELEVATED' ? 'AI detected potential stressors requiring deeper review.' :
                      'Routine periodic assessment.'
                    }
                    className={`px-2 py-1 text-[10px] font-bold uppercase tracking-wider rounded border cursor-help ${getPriorityColor(c.priorityTier)}`}
                  >
                    {c.priorityTier}
                  </span>
                </td>
                <td className="p-4 text-gray-600 dark:text-gray-400 font-mono text-xs">{c.submissionDate}</td>
                <td className="p-4 text-gray-500">PENDING</td>
                <td className="p-4 text-right flex justify-end gap-3">
                  <button onClick={() => handleSelectCase(c)} className="text-[var(--color-brand-green)] font-medium hover:underline">Open Case &rarr;</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );

  // ----------------------------------------------------------------------
  // VIEW: ANALYTICS (CALIBRATION)
  // ----------------------------------------------------------------------
  const renderAnalytics = () => (
    <div className="max-w-5xl mx-auto p-8 space-y-6 animate-in fade-in">
      <div className="flex items-center gap-4 mb-4">
        <button onClick={() => setActiveTab("QUEUE")} className="text-gray-500 hover:text-foreground">&larr; Back to Queue</button>
        <h1 className="text-3xl font-bold tracking-tight">Calibration Analytics</h1>
      </div>

      <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-900/50 p-4 rounded-lg flex items-start gap-3">
        <span className="text-blue-500 text-xl">ℹ️</span>
        <p className="text-sm text-blue-800 dark:text-blue-300">
          <strong>Framing Note:</strong> Metrics below are for personal and team calibration discussions only. 
          A high or low override rate is an indicator for closer review of AI or clinical patterns—it is <strong>not</strong> a performance score.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-8">
        <div className="bg-white dark:bg-[#111] p-6 rounded-lg border dark:border-gray-800 shadow-sm">
          <h3 className="text-lg font-bold mb-2">My Override Rate</h3>
          <div className="text-4xl font-light mb-4">12.5%</div>
          <p className="text-sm text-gray-500">14 Overrides out of 112 Determinations this quarter.</p>
        </div>

        {isClinicalLead && (
          <div className="bg-white dark:bg-[#111] p-6 rounded-lg border dark:border-gray-800 shadow-sm">
            <h3 className="text-lg font-bold mb-2">Team Aggregate Rate</h3>
            <div className="text-4xl font-light mb-4 text-purple-600 dark:text-purple-400">14.2%</div>
            <p className="text-sm text-gray-500">Aggregated securely without exposing specific clinical records.</p>
          </div>
        )}
      </div>
    </div>
  );

  // ----------------------------------------------------------------------
  // VIEW: SPLIT WORKSPACE
  // ----------------------------------------------------------------------
  const renderWorkspace = () => {
    if (!selectedCase) return null;

    return (
      <div className="flex h-[calc(100vh-64px)] overflow-hidden animate-in fade-in relative">
        
        {/* LEFT PANEL */}
        <div className="w-[65%] overflow-y-auto p-8 border-r dark:border-gray-800 bg-white dark:bg-black">
          <div className="flex items-center justify-between mb-8">
            <div className="flex items-center gap-4">
              <button onClick={() => setSelectedCase(null)} className="text-gray-400 hover:text-foreground">
                &larr; Back
              </button>
              <h2 className="text-2xl font-bold tracking-tight">Case File: {selectedCase.officerName}</h2>
              {selectedCase.isAppeal && (
                <span className="px-3 py-1 bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-400 font-bold rounded text-xs tracking-wide">APPEAL REVIEW</span>
              )}
            </div>
            
            {/* CONSULTATION BUTTON */}
            <button 
              onClick={() => setShowConsultModal(true)}
              className="flex items-center gap-2 border dark:border-gray-700 bg-gray-50 dark:bg-[#1a1a1a] px-4 py-2 rounded text-sm font-medium hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
            >
              Request Peer Consult
            </button>
          </div>

          {/* Transcript Sections (Abbreviated for space) */}
          <section className="mb-10">
            <h3 className="font-bold text-lg border-b dark:border-gray-800 pb-2 mb-4">Structured Interview Transcript</h3>
            <div className="space-y-6">
              {TOPIC_HEADERS.map((topic, i) => (
                <div key={i}>
                  <h4 className="font-semibold text-foreground mb-1">{topic}</h4>
                  <div className="p-3 border dark:border-gray-800 bg-white dark:bg-[#111] rounded text-sm text-gray-600 dark:text-gray-400">
                    [Psychiatrist notes / transcript for this domain will populate here...]
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>

        {/* RIGHT PANEL: AI Summary & Form */}
        <div className="w-[35%] overflow-y-auto bg-gray-50 dark:bg-[#111] flex flex-col relative">
          <div className="sticky top-0 bg-yellow-100 dark:bg-yellow-900/20 text-yellow-800 dark:text-yellow-500 text-xs font-bold uppercase tracking-wider p-3 text-center border-b border-yellow-200 dark:border-yellow-900/50 z-10 shadow-sm">
            AI-organized information to support your review<br/>
            <span className="text-[10px] opacity-80">— NOT a recommendation or diagnosis —</span>
          </div>

          <div className="p-6 space-y-8">
            
            {selectedCase.aiSummary && (
              <section className="space-y-4">
                <h3 className="font-bold text-lg border-b dark:border-gray-800 pb-2">AI Domain Summaries</h3>
                {Object.entries(selectedCase.aiSummary).map(([domain, text], i) => (
                  <div key={i} className="bg-white dark:bg-black border dark:border-gray-800 rounded-lg p-4 shadow-sm">
                    <h4 className="font-semibold text-xs text-gray-500 uppercase tracking-widest mb-2">
                      {domain.replace(/([A-Z])/g, ' $1').trim()}
                    </h4>
                    <p className="text-sm text-foreground leading-relaxed">{text as string}</p>
                  </div>
                ))}
              </section>
            )}

            <section className="bg-white dark:bg-black border dark:border-gray-800 rounded-lg p-5 shadow-sm">
              <h3 className="font-bold text-lg border-b dark:border-gray-800 pb-2 mb-4">Fitness Determination</h3>
              <div className="space-y-4">
                <select className="w-full border dark:border-gray-700 bg-gray-50 dark:bg-[#111] rounded px-3 py-2 text-sm outline-none font-medium" value={determination} onChange={(e) => setDetermination(e.target.value)}>
                  <option value="" disabled>Select Determination...</option>
                  <option value="Fit">Fit for Duty</option>
                  <option value="Fit with Monitoring">Fit with Monitoring</option>
                  <option value="Restricted">Restricted Duty</option>
                  <option value="Unfit">Unfit for Duty</option>
                </select>
                {/* Override Logic */}
                {isOverrideRequired() && (
                  <div className="bg-red-50 dark:bg-red-900/10 border border-red-200 dark:border-red-900/50 p-4 rounded-lg">
                    <label className="block text-xs font-bold uppercase text-red-800 dark:text-red-400 mb-2">Override Reason (Required)</label>
                    <textarea className="w-full border border-red-300 dark:border-red-800 bg-white dark:bg-black rounded p-2 text-sm outline-none focus:ring-1 focus:ring-red-500" rows={2} value={overrideReason} onChange={(e) => setOverrideReason(e.target.value)} />
                  </div>
                )}
              </div>
              <div className="flex gap-3 mt-6 pt-4 border-t dark:border-gray-800">
                <button className="flex-1 py-2 rounded border dark:border-gray-700 font-medium text-sm hover:bg-gray-50 dark:hover:bg-gray-800">Save Draft</button>
                <button className="flex-1 py-2 rounded bg-[var(--color-brand-charcoal)] dark:bg-white text-white dark:text-black font-medium text-sm disabled:opacity-50" disabled={!determination || (isOverrideRequired() && !overrideReason)} onClick={() => setSelectedCase(null)}>Submit Final</button>
              </div>
            </section>
          </div>
        </div>

        {/* CONSULTATION MODAL */}
        {showConsultModal && (
          <div className="absolute inset-0 bg-black/50 z-50 flex items-center justify-center backdrop-blur-sm animate-in fade-in">
            <div className="bg-white dark:bg-[#111] border dark:border-gray-800 rounded-lg p-6 w-[500px] shadow-2xl">
              <h3 className="text-xl font-bold mb-4">Request Peer Consultation</h3>
              <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
                This grants temporary read-only access to this specific case. You remain responsible for the final determination.
              </p>
              <div className="space-y-4">
                <select className="w-full border dark:border-gray-700 rounded p-2 text-sm bg-white dark:bg-black">
                  <option>Select Colleague...</option>
                  <option>Dr. Ahmed Musa (Clinical Lead)</option>
                  <option>Dr. Jane Doe</option>
                </select>
                <textarea 
                  className="w-full border dark:border-gray-700 rounded p-2 text-sm bg-white dark:bg-black" 
                  rows={4} 
                  placeholder="What specifically do you want input on?"
                  value={consultNote}
                  onChange={(e) => setConsultNote(e.target.value)}
                />
              </div>
              <div className="flex justify-end gap-3 mt-6">
                <button onClick={() => setShowConsultModal(false)} className="px-4 py-2 text-sm font-medium text-gray-500">Cancel</button>
                <button onClick={() => {alert("Consultation request sent. Access logged."); setShowConsultModal(false);}} className="px-4 py-2 text-sm font-medium bg-[var(--color-brand-green)] text-white rounded">Send Request</button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  };

  // ----------------------------------------------------------------------
  // REASSIGN MODAL
  // ----------------------------------------------------------------------
  const renderReassignModal = () => {
    if (!showReassignModal) return null;
    return (
      <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center backdrop-blur-sm animate-in fade-in">
        <div className="bg-white dark:bg-[#111] border dark:border-gray-800 rounded-lg p-6 w-[500px] shadow-2xl">
          <h3 className="text-xl font-bold mb-4 text-red-600">Reassign Case(s)</h3>
          <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
            {reassignCaseId === "ALL" ? "You are bulk-reassigning ALL pending cases for the selected psychiatrist." : "Reassigning a specific case."}
            <br/><br/>
            <strong>Note:</strong> Appeal routing rules are strictly enforced. An appealed case will automatically skip reassignment if the target is the original deciding psychiatrist.
          </p>
          <div className="space-y-4">
            <select className="w-full border dark:border-gray-700 rounded p-2 text-sm bg-white dark:bg-black" value={reassignTarget} onChange={e => setReassignTarget(e.target.value)}>
              <option value="">Select Target Psychiatrist...</option>
              <option>Dr. Ahmed Musa</option>
              <option>Dr. Jane Doe</option>
            </select>
          </div>
          <div className="flex justify-end gap-3 mt-6">
            <button onClick={() => setShowReassignModal(false)} className="px-4 py-2 text-sm font-medium text-gray-500">Cancel</button>
            <button 
              disabled={!reassignTarget}
              onClick={() => {alert("Reassignment executed and logged."); setShowReassignModal(false);}} 
              className="px-4 py-2 text-sm font-medium bg-red-600 text-white rounded disabled:opacity-50"
            >
              Confirm Reassignment
            </button>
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
      <header className="bg-[var(--color-brand-charcoal)] dark:bg-[#111] text-white h-16 flex items-center justify-between px-6 shadow-md z-20 relative">
        <div className="flex items-center gap-8">
          <Link href="/" className="flex items-center gap-3 hover:opacity-80 transition-opacity">
            <div className="w-8 h-8 rounded flex items-center justify-center overflow-hidden bg-white">
              <Image src="/logo.jpg" alt="Alethia Logo" width={32} height={32} className="object-cover mix-blend-multiply" />
            </div>
            <span className="font-bold tracking-wide hidden sm:block">Alethia Clinical Workspace</span>
          </Link>
          
          {/* MOCK ROLE TOGGLE FOR DEMONSTRATION */}
          <label className="flex items-center gap-2 text-xs bg-white/10 px-3 py-1 rounded cursor-pointer hover:bg-white/20 transition-colors">
            <input type="checkbox" checked={isClinicalLead} onChange={(e) => {setIsClinicalLead(e.target.checked); setActiveTab("QUEUE"); setSelectedCase(null);}} className="accent-[var(--color-brand-green)]" />
            View as Clinical Lead
          </label>
        </div>
        
        <div className="flex items-center gap-4 text-sm font-medium">
          <span className="px-3 py-1 bg-white/10 rounded-full">{isClinicalLead ? "Dr. Ahmed Musa (Lead)" : "Dr. Sarah Alabi"}</span>
        </div>
      </header>

      {selectedCase ? renderWorkspace() : (activeTab === "QUEUE" ? renderDashboardHome() : renderAnalytics())}
      {renderReassignModal()}
    </div>
  );
}
