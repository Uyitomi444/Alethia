"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";

// ----------------------------------------------------------------------
// DATA TYPES & STRICT MOCKS (No Clinical Fields Allowed)
// ----------------------------------------------------------------------
type DeterminationCategory = "FIT" | "FIT_WITH_MONITORING" | "RESTRICTED" | "UNFIT" | "PENDING" | "NOT_STARTED";

interface OfficerRosterItem {
  id: string;
  fullName: string;
  badgeNumber: string;
  rank: string;
  unitCommand: string;
  status: DeterminationCategory;
  renewalDate: string | null;
  isAppealEligible: boolean;
}

// Ensure these mock records contain NO clinical narrative whatsoever
const MOCK_ROSTER: OfficerRosterItem[] = [
  { id: "o1", fullName: "Oluwaseun Adebayo", badgeNumber: "NPR-4921", rank: "Inspector", unitCommand: "Rapid Response Squad (RRS)", status: "RESTRICTED", renewalDate: "2026-08-15", isAppealEligible: true },
  { id: "o2", fullName: "Chidi Nwachukwu", badgeNumber: "NPR-1022", rank: "Corporal", unitCommand: "Traffic Division", status: "PENDING", renewalDate: null, isAppealEligible: false },
  { id: "o3", fullName: "Amina Bello", badgeNumber: "NPR-881", rank: "Sergeant", unitCommand: "CID", status: "FIT", renewalDate: "2027-01-10", isAppealEligible: false },
  { id: "o4", fullName: "Emeka Okafor", badgeNumber: "NPR-441", rank: "DSP", unitCommand: "Cybercrime Unit", status: "FIT_WITH_MONITORING", renewalDate: "2026-12-01", isAppealEligible: false },
  { id: "o5", fullName: "Zainab Usman", badgeNumber: "NPR-992", rank: "Inspector", unitCommand: "Rapid Response Squad (RRS)", status: "NOT_STARTED", renewalDate: null, isAppealEligible: false },
];

// ----------------------------------------------------------------------
// COMPONENTS
// ----------------------------------------------------------------------

export default function AgencyDashboard() {
  const [activeTab, setActiveTab] = useState<"OVERVIEW" | "ROSTER" | "ANALYTICS">("OVERVIEW");
  const [searchQuery, setSearchQuery] = useState("");
  const [filterUnit, setFilterUnit] = useState("ALL");

  const filteredRoster = MOCK_ROSTER.filter(o => {
    if (filterUnit !== "ALL" && o.unitCommand !== filterUnit) return false;
    if (searchQuery && !o.fullName.toLowerCase().includes(searchQuery.toLowerCase()) && !o.badgeNumber.toLowerCase().includes(searchQuery.toLowerCase())) return false;
    return true;
  });

  const getStatusColor = (status: DeterminationCategory) => {
    switch(status) {
      case "FIT": return "text-green-700 bg-green-100 dark:bg-green-900/30 dark:text-green-400 border-green-200 dark:border-green-900";
      case "FIT_WITH_MONITORING": return "text-yellow-700 bg-yellow-100 dark:bg-yellow-900/30 dark:text-yellow-400 border-yellow-200 dark:border-yellow-900";
      case "RESTRICTED": return "text-orange-800 bg-orange-100 dark:bg-orange-900/30 dark:text-orange-400 border-orange-200 dark:border-orange-900";
      case "UNFIT": return "text-red-800 bg-red-100 dark:bg-red-900/30 dark:text-red-500 border-red-200 dark:border-red-900";
      case "PENDING": return "text-purple-800 bg-purple-100 dark:bg-purple-900/30 dark:text-purple-400 border-purple-200 dark:border-purple-900";
      default: return "text-gray-600 bg-gray-100 dark:bg-gray-800 dark:text-gray-400 border-gray-200 dark:border-gray-700";
    }
  };

  const getStatusLabel = (status: DeterminationCategory) => status.replace(/_/g, " ");

  // ----------------------------------------------------------------------
  // VIEW: OVERVIEW
  // ----------------------------------------------------------------------
  const renderOverview = () => {
    const counts = { FIT: 142, FIT_WITH_MONITORING: 18, RESTRICTED: 5, UNFIT: 2, PENDING: 12, NOT_STARTED: 45 };
    const total = Object.values(counts).reduce((a, b) => a + b, 0);

    return (
      <div className="space-y-12 animate-in fade-in duration-500">
        <h2 className="text-2xl font-bold tracking-tight">Agency Overview</h2>
        
        {/* 1. BOLD STAT-BAND */}
        <div className="flex flex-col md:flex-row justify-between items-center pb-8 border-b border-gray-100 dark:border-gray-800">
          <div className="flex flex-col w-full md:w-auto text-center md:text-left mb-6 md:mb-0">
            <span className="text-4xl font-extrabold tracking-tight">{total}</span>
            <span className="text-sm font-medium text-gray-500 mt-1">Total Active Officers</span>
          </div>
          <div className="hidden md:block w-px h-12 bg-gray-200 dark:bg-gray-800"></div>
          <div className="flex flex-col w-full md:w-auto text-center md:text-left mb-6 md:mb-0">
            <span className="text-4xl font-extrabold tracking-tight text-[var(--color-brand-green)]">{Math.round((counts.FIT + counts.FIT_WITH_MONITORING)/total * 100)}%</span>
            <span className="text-sm font-medium text-gray-500 mt-1">Currently Certified</span>
          </div>
          <div className="hidden md:block w-px h-12 bg-gray-200 dark:bg-gray-800"></div>
          <div className="flex flex-col w-full md:w-auto text-center md:text-left mb-6 md:mb-0">
            <span className="text-4xl font-extrabold tracking-tight">4.2<span className="text-2xl font-medium text-gray-400">d</span></span>
            <span className="text-sm font-medium text-gray-500 mt-1">Avg. Review Turnaround</span>
          </div>
          <div className="hidden md:block w-px h-12 bg-gray-200 dark:bg-gray-800"></div>
          <div className="flex flex-col w-full md:w-auto text-center md:text-left">
            <span className="text-4xl font-extrabold tracking-tight text-red-600 dark:text-red-500">12</span>
            <span className="text-sm font-medium text-gray-500 mt-1">Renewals Overdue</span>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* 2. WIDGET-CARD: Certification Status Distribution */}
          <div className="bg-white dark:bg-[#111] border border-gray-100 dark:border-gray-800 rounded-2xl p-10 shadow-sm">
            <h3 className="font-semibold text-lg text-foreground mb-8">Certification Distribution</h3>
            <div className="flex items-center gap-10">
              {/* Fake Donut Chart via CSS conic-gradient */}
              <div className="w-48 h-48 rounded-full flex items-center justify-center shrink-0 shadow-inner" style={{
                background: "conic-gradient(#22c55e 0% 60%, #eab308 60% 70%, #f97316 70% 75%, #ef4444 75% 77%, #a855f7 77% 85%, #f3f4f6 85% 100%)"
              }}>
                <div className="w-32 h-32 bg-white dark:bg-[#111] rounded-full flex flex-col items-center justify-center shadow-md">
                  <span className="text-2xl font-bold">{total}</span>
                  <span className="text-xs text-gray-500 uppercase tracking-wider font-bold mt-1">Total</span>
                </div>
              </div>
              <ul className="space-y-4 text-sm w-full">
                <li className="flex items-center justify-between"><div className="flex items-center gap-3"><div className="w-3 h-3 bg-green-500 rounded-full shadow-sm"></div> <span className="font-medium text-gray-700 dark:text-gray-300">Fully Cleared</span></div> <span className="font-bold">{Math.round(counts.FIT/total*100)}%</span></li>
                <li className="flex items-center justify-between"><div className="flex items-center gap-3"><div className="w-3 h-3 bg-yellow-500 rounded-full shadow-sm"></div> <span className="font-medium text-gray-700 dark:text-gray-300">Monitoring</span></div> <span className="font-bold">{Math.round(counts.FIT_WITH_MONITORING/total*100)}%</span></li>
                <li className="flex items-center justify-between"><div className="flex items-center gap-3"><div className="w-3 h-3 bg-orange-500 rounded-full shadow-sm"></div> <span className="font-medium text-gray-700 dark:text-gray-300">Restricted</span></div> <span className="font-bold text-gray-400">{counts.RESTRICTED}</span></li>
                <li className="flex items-center justify-between"><div className="flex items-center gap-3"><div className="w-3 h-3 bg-red-500 rounded-full shadow-sm"></div> <span className="font-medium text-gray-700 dark:text-gray-300">Unfit</span></div> <span className="font-bold text-gray-400">{counts.UNFIT}</span></li>
                <li className="flex items-center justify-between"><div className="flex items-center gap-3"><div className="w-3 h-3 bg-purple-500 rounded-full shadow-sm"></div> <span className="font-medium text-gray-700 dark:text-gray-300">Pending Review</span></div> <span className="font-bold text-gray-400">{counts.PENDING}</span></li>
              </ul>
            </div>
          </div>

          {/* 3. WIDGET-CARD: Upcoming Renewals */}
          <div className="bg-white dark:bg-[#111] border border-gray-100 dark:border-gray-800 rounded-2xl p-10 shadow-sm flex flex-col">
            <h3 className="font-semibold text-lg text-foreground mb-2">Upcoming Renewals</h3>
            <p className="text-sm text-gray-500 mb-8">Officers due for reassessment in the near term.</p>
            
            <div className="space-y-4 flex-1">
              <div className="flex items-center justify-between p-4 border border-red-100 dark:border-red-900/30 rounded-xl bg-red-50 dark:bg-red-900/10 shadow-sm">
                <span className="font-semibold text-red-800 dark:text-red-400">Next 30 Days</span>
                <span className="text-2xl font-bold text-red-600 dark:text-red-500">12</span>
              </div>
              <div className="flex items-center justify-between p-4 border border-orange-100 dark:border-orange-900/30 rounded-xl bg-orange-50 dark:bg-orange-900/10 shadow-sm">
                <span className="font-semibold text-orange-800 dark:text-orange-400">Next 60 Days</span>
                <span className="text-2xl font-bold text-orange-600 dark:text-orange-500">28</span>
              </div>
              <div className="flex items-center justify-between p-4 border border-blue-100 dark:border-blue-900/30 rounded-xl bg-blue-50 dark:bg-blue-900/10 shadow-sm">
                <span className="font-semibold text-blue-800 dark:text-blue-400">Next 90 Days</span>
                <span className="text-2xl font-bold text-blue-600 dark:text-blue-500">45</span>
              </div>
            </div>

            <button className="w-full mt-8 py-3 bg-[var(--color-brand-charcoal)] text-white font-medium rounded-lg hover:bg-black transition-colors shadow-sm">
              Bulk Invite 30-Day Cohort &rarr;
            </button>
          </div>
        </div>
      </div>
    );
  };

  // ----------------------------------------------------------------------
  // VIEW: ROSTER
  // ----------------------------------------------------------------------
  const renderRoster = () => (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="flex justify-between items-end">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Officer Roster</h2>
          <p className="text-sm text-gray-500">Search and filter active statuses. Clinical records are inaccessible.</p>
        </div>
        <div className="flex gap-3">
          <button onClick={() => alert("Simulating export of roster (names, status, dates only)...")} className="text-sm font-medium border dark:border-gray-700 bg-white dark:bg-black px-4 py-2 rounded shadow-sm hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors">
            Export Roster (.csv)
          </button>
          <button onClick={() => alert("Bulk inviting filtered officers to begin intake...")} className="text-sm font-medium bg-[var(--color-brand-green)] text-white px-4 py-2 rounded shadow-sm hover:opacity-90 transition-opacity">
            Bulk Invite to Intake
          </button>
        </div>
      </div>

      <div className="bg-white dark:bg-[#111] border dark:border-gray-800 rounded-lg overflow-hidden shadow-sm">
        <div className="p-4 border-b dark:border-gray-800 flex gap-4 bg-gray-50 dark:bg-[#1a1a1a]">
          <input 
            type="text" 
            placeholder="Search name or badge number..." 
            className="flex-1 px-3 py-2 border dark:border-gray-700 rounded bg-white dark:bg-black text-sm outline-none focus:ring-1 focus:ring-[var(--color-brand-green)]"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
          <select 
            className="w-48 px-3 py-2 border dark:border-gray-700 rounded bg-white dark:bg-black text-sm outline-none"
            value={filterUnit}
            onChange={(e) => setFilterUnit(e.target.value)}
          >
            <option value="ALL">All Units</option>
            <option value="Rapid Response Squad (RRS)">Rapid Response Squad</option>
            <option value="CID">CID</option>
            <option value="Traffic Division">Traffic Division</option>
          </select>
        </div>

        <table className="w-full text-left text-sm">
          <thead className="bg-gray-50 dark:bg-[#1a1a1a] text-gray-500 border-b dark:border-gray-800 uppercase tracking-wider text-[10px]">
            <tr>
              <th className="p-4 font-bold">Officer</th>
              <th className="p-4 font-bold">Unit / Command</th>
              <th className="p-4 font-bold">Current Status</th>
              <th className="p-4 font-bold">Renewal Date</th>
              <th className="p-4 font-bold text-right">Certificate</th>
            </tr>
          </thead>
          <tbody className="divide-y dark:divide-gray-800">
            {filteredRoster.map(o => (
              <tr key={o.id} className="hover:bg-gray-50 dark:hover:bg-[#1a1a1a] transition-colors">
                <td className="p-4">
                  <div className="font-bold text-foreground">{o.fullName}</div>
                  <div className="text-xs text-gray-500">{o.rank} • {o.badgeNumber}</div>
                </td>
                <td className="p-4 text-gray-600 dark:text-gray-400">{o.unitCommand}</td>
                <td className="p-4">
                  <span className={`px-2 py-1 text-[10px] font-bold uppercase tracking-wider rounded border ${getStatusColor(o.status)}`}>
                    {getStatusLabel(o.status)}
                  </span>
                  {o.isAppealEligible && <span className="ml-2 text-xs text-purple-600">Appeal Active</span>}
                </td>
                <td className="p-4 text-gray-600 dark:text-gray-400 font-mono text-xs">{o.renewalDate || "—"}</td>
                <td className="p-4 text-right">
                  <button 
                    disabled={!o.renewalDate}
                    onClick={() => alert(`Viewing Official Certificate for ${o.fullName}. Note: Contains NO clinical data.`)}
                    className="text-[var(--color-brand-green)] font-medium text-xs uppercase tracking-wide hover:underline disabled:opacity-30 disabled:hover:no-underline"
                  >
                    View Doc
                  </button>
                </td>
              </tr>
            ))}
            {filteredRoster.length === 0 && (
              <tr><td colSpan={5} className="p-8 text-center text-gray-500">No officers found matching criteria.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );

  // ----------------------------------------------------------------------
  // VIEW: ANALYTICS (K-Anonymity Enforced)
  // ----------------------------------------------------------------------
  const renderAnalytics = () => {
    // Simulate K-Anonymity Threshold Logic
    // In our mock, if they select "Rapid Response Squad (RRS)", the count is 2, which is < 5.
    const isGroupTooSmall = filterUnit !== "ALL" && filteredRoster.length < 5;

    return (
      <div className="space-y-6 animate-in fade-in duration-500">
        <div className="flex justify-between items-end border-b dark:border-gray-800 pb-4">
          <div>
            <h2 className="text-2xl font-bold tracking-tight">Command Analytics</h2>
            <p className="text-sm text-gray-500">Aggregate trends across your agency.</p>
          </div>
          <div className="flex gap-4">
            <select 
              className="px-3 py-2 border dark:border-gray-700 rounded bg-white dark:bg-black text-sm outline-none"
              value={filterUnit}
              onChange={(e) => setFilterUnit(e.target.value)}
            >
              <option value="ALL">Entire Agency</option>
              <option value="Rapid Response Squad (RRS)">Rapid Response Squad (RRS)</option>
              <option value="CID">CID</option>
            </select>
          </div>
        </div>

        {isGroupTooSmall ? (
          <div className="bg-red-50 dark:bg-red-900/10 border border-red-200 dark:border-red-900/50 p-8 rounded-lg text-center flex flex-col items-center justify-center py-20">
            <div className="w-16 h-16 bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-500 rounded-full flex items-center justify-center mb-4">
               <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect width="18" height="11" x="3" y="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
            </div>
            <h3 className="text-xl font-bold text-red-800 dark:text-red-400 mb-2">Insufficient Group Size</h3>
            <p className="text-red-600 dark:text-red-500 max-w-md">
              The selected unit ({filterUnit}) contains fewer than 5 active records. 
              To strictly protect the privacy of individual officers, aggregate reporting is disabled for small cohorts.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-white dark:bg-[#111] p-6 rounded-lg border dark:border-gray-800 shadow-sm min-h-[300px] flex items-center justify-center">
              <span className="text-gray-400">Time-to-Certification Trends Chart (Simulated)</span>
            </div>
            <div className="bg-white dark:bg-[#111] p-6 rounded-lg border dark:border-gray-800 shadow-sm min-h-[300px] flex items-center justify-center">
              <span className="text-gray-400">Status Distribution Trends Chart (Simulated)</span>
            </div>
          </div>
        )}
      </div>
    );
  };

  // ----------------------------------------------------------------------
  // RENDER MAIN
  // ----------------------------------------------------------------------
  return (
    <div className="min-h-screen bg-gray-50 dark:bg-[#0a0a0a] text-foreground font-sans">
      
      {/* HEADER */}
      <header className="bg-white dark:bg-[#111] border-b dark:border-gray-800 h-16 flex items-center justify-between px-8 z-20 relative shadow-sm">
        <Link href="/" className="flex items-center gap-3 hover:opacity-80 transition-opacity">
          <div className="w-8 h-8 rounded flex items-center justify-center overflow-hidden bg-white border">
            <Image src="/logo.jpg" alt="Alethia Logo" width={32} height={32} className="object-cover mix-blend-multiply" />
          </div>
          <span className="font-bold tracking-tight text-[var(--color-brand-charcoal)] dark:text-white">Alethia Command Console</span>
        </Link>
        <div className="flex items-center gap-4 text-sm font-medium">
          <span className="text-gray-500">Nigeria Police Force (NPF)</span>
          <span className="px-3 py-1 bg-gray-100 dark:bg-gray-800 rounded">Agency Admin</span>
        </div>
      </header>

      {/* NAVIGATION TABS */}
      <div className="bg-white dark:bg-[#111] border-b dark:border-gray-800 px-8">
        <div className="max-w-6xl mx-auto flex gap-8">
          <button 
            className={`py-4 font-bold text-sm border-b-2 transition-colors ${activeTab === "OVERVIEW" ? "border-[var(--color-brand-green)] text-[var(--color-brand-green)]" : "border-transparent text-gray-500 hover:text-foreground"}`}
            onClick={() => setActiveTab("OVERVIEW")}
          >
            Overview
          </button>
          <button 
            className={`py-4 font-bold text-sm border-b-2 transition-colors ${activeTab === "ROSTER" ? "border-[var(--color-brand-green)] text-[var(--color-brand-green)]" : "border-transparent text-gray-500 hover:text-foreground"}`}
            onClick={() => setActiveTab("ROSTER")}
          >
            Officer Roster
          </button>
          <button 
            className={`py-4 font-bold text-sm border-b-2 transition-colors ${activeTab === "ANALYTICS" ? "border-[var(--color-brand-green)] text-[var(--color-brand-green)]" : "border-transparent text-gray-500 hover:text-foreground"}`}
            onClick={() => setActiveTab("ANALYTICS")}
          >
            Analytics & Reporting
          </button>
        </div>
      </div>

      {/* MAIN CONTENT */}
      <main className="max-w-6xl mx-auto p-8 pt-10">
        {activeTab === "OVERVIEW" && renderOverview()}
        {activeTab === "ROSTER" && renderRoster()}
        {activeTab === "ANALYTICS" && renderAnalytics()}
      </main>

    </div>
  );
}
