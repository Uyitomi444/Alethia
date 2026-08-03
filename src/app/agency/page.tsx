"use client";

import Link from "next/link";
import Image from "next/image";
import React, { useState, useEffect } from "react";

type AgencyTab = "dashboard" | "roster" | "registry" | "analytics";

interface Officer {
  badge: string;
  name: string;
  rank: string;
  unit: string;
  firearm: boolean;
  assignmentTrack: "FIELD" | "DESK" | "DUAL" | "UNSET";
}

const INITIAL_ROSTER: Officer[] = [
  { badge: "NPF/AR/118432", name: "Insp. C. Adeyemi", rank: "Inspector", unit: "Mobile Force Sqn 3", firearm: true, assignmentTrack: "FIELD" },
  { badge: "NPF/AR/118440", name: "Sgt. F. Okonkwo", rank: "Sergeant", unit: "Area Command 2", firearm: true, assignmentTrack: "DESK" },
  { badge: "NPF/AR/118455", name: "Cst. M. Ibrahim", rank: "Constable", unit: "Area Command 2", firearm: false, assignmentTrack: "DESK" },
  { badge: "NPF/AR/118461", name: "ASP T. Danladi", rank: "Asst. Superintendent", unit: "Special Protection Unit", firearm: true, assignmentTrack: "FIELD" },
  { badge: "NPF/AR/118470", name: "DSP K. Eze", rank: "Deputy Superintendent", unit: "Command HQ", firearm: true, assignmentTrack: "DUAL" },
  { badge: "NPF/AR/118488", name: "Cpl. J. Bello", rank: "Corporal", unit: "Mobile Force Sqn 3", firearm: false, assignmentTrack: "UNSET" },
];

interface CertRecord {
  badge: string;
  name: string;
  rank: string;
  unit: string;
  status: "FIT" | "FIT WITH MONITORING" | "RESTRICTED" | "EXPIRED";
  limitations: string;
  issued: string;
  expires: string;
  expSoon: boolean;
}

const CERTS: CertRecord[] = [
  { badge: "NPF/AR/118432", name: "Insp. C. Adeyemi", rank: "Inspector", unit: "Mobile Force Sqn 3", status: "FIT", limitations: "None", issued: "12 Feb 2026", expires: "12 Feb 2027", expSoon: false },
  { badge: "NPF/AR/118440", name: "Sgt. F. Okonkwo", rank: "Sergeant", unit: "Area Command 2", status: "FIT WITH MONITORING", limitations: "Quarterly clinical follow-up", issued: "03 Jan 2026", expires: "03 Jan 2027", expSoon: false },
  { badge: "NPF/AR/118455", name: "Cst. M. Ibrahim", rank: "Constable", unit: "Area Command 2", status: "RESTRICTED", limitations: "Desk assignment only; no firearm authorization", issued: "20 Nov 2025", expires: "20 Aug 2026", expSoon: true },
  { badge: "NPF/AR/118461", name: "ASP T. Danladi", rank: "Asst. Superintendent", unit: "Special Protection Unit", status: "FIT", limitations: "None", issued: "15 Mar 2026", expires: "15 Mar 2027", expSoon: false },
  { badge: "NPF/AR/118470", name: "DSP K. Eze", rank: "Deputy Superintendent", unit: "Command HQ", status: "EXPIRED", limitations: "—", issued: "01 Jun 2025", expires: "01 Jun 2026", expSoon: true },
];

const STATUS_STYLE = {
  FIT: { bg: "#1B733914", color: "#1B7339" },
  "FIT WITH MONITORING": { bg: "#1B733914", color: "#1B7339" },
  RESTRICTED: { bg: "#b8791f14", color: "#b8791f" },
  EXPIRED: { bg: "#b83a2f14", color: "#b83a2f" },
};

const FIELD_MAPPINGS = [
  { csvCol: "full_name", field: "Name" },
  { csvCol: "svc_no", field: "Badge Number" },
  { csvCol: "grade", field: "Rank" },
  { csvCol: "posting", field: "Unit" },
];

const VALIDATION_ERRORS = [
  { row: 14, msg: "Duplicate badge number NPF/AR/118440" },
  { row: 37, msg: "Missing required field: Rank" },
];

const COMMAND_MATRIX = [
  { command: "Lagos State Command", officers: 340, pct: 92 },
  { command: "Ogun State Command", officers: 210, pct: 88 },
  { command: "Mobile Force Sqn 3", officers: 64, pct: 81 },
  { command: "Special Protection Unit", officers: 7, pct: 0, suppressed: true },
  { command: "Command HQ Detail", officers: 22, pct: 95 },
];

export default function AgencyPortalPage() {
  const [tab, setTab] = useState<AgencyTab>("dashboard");
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  // Roster State
  const [roster, setRoster] = useState<Officer[]>(INITIAL_ROSTER);
  const [rosterChecked, setRosterChecked] = useState<Record<string, boolean>>({});
  const [showImport, setShowImport] = useState(false);

  // Registry State
  const [regSearch, setRegSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [showCert, setShowCert] = useState(false);
  const [activeCertBadge, setActiveCertBadge] = useState<string | null>(null);

  // For-Cause / Post-Incident Referral Modal State
  const [showReferralModal, setShowReferralModal] = useState(false);
  const [refType, setRefType] = useState<"FOR_CAUSE" | "POST_INCIDENT">("FOR_CAUSE");
  const [refConcern, setRefConcern] = useState("");
  const [refOfficerBadge, setRefOfficerBadge] = useState("");

  // Toast State
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3200);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  // Donut calculations
  const fitCount = 248;
  const monitorCount = 42;
  const restrictedCount = 18;
  const pendingCount = 32;
  const totalOfficers = fitCount + monitorCount + restrictedCount + pendingCount;
  const fitPct = Math.round((fitCount / totalOfficers) * 100);

  const a1 = (fitCount / totalOfficers) * 360;
  const a2 = a1 + (monitorCount / totalOfficers) * 360;
  const a3 = a2 + (restrictedCount / totalOfficers) * 360;
  const donutGradient = `conic-gradient(#1B7339 0deg ${a1}deg, #5fd18a ${a1}deg ${a2}deg, #b8791f ${a2}deg ${a3}deg, #b83a2f ${a3}deg 360deg)`;

  const handleToggleRoster = (badge: string) => {
    setRosterChecked((prev) => ({ ...prev, [badge]: !prev[badge] }));
  };

  const handleToggleFirearm = (badge: string) => {
    setRoster((prev) =>
      prev.map((o) => (o.badge === badge ? { ...o, firearm: !o.firearm } : o))
    );
  };

  const handleGenerateVouchers = () => {
    const n = Object.values(rosterChecked).filter(Boolean).length;
    if (!n) return;
    setToast(`${n} CBT appointment voucher(s) generated (PDF with QR + PIN).`);
  };

  const selectedCount = Object.values(rosterChecked).filter(Boolean).length;

  const filteredCerts = CERTS.filter((c) => {
    const matchStatus = statusFilter === "ALL" || c.status.startsWith(statusFilter);
    const q = regSearch.toLowerCase();
    const matchSearch =
      !q || c.name.toLowerCase().includes(q) || c.badge.toLowerCase().includes(q);
    return matchStatus && matchSearch;
  });

  const activeCert = CERTS.find((c) => c.badge === activeCertBadge) || CERTS[0];

  return (
    <div className="min-h-screen bg-[#F8F9FA] text-[#121814] flex flex-col lg:flex-row max-w-full overflow-x-hidden font-sans selection:bg-[#1B7339] selection:text-white">
      {/* MOBILE TOP BAR */}
      <div className="lg:hidden bg-[#0d1210] text-[#F8F9FA] px-6 py-4 flex items-center justify-between border-b border-[#ffffff14] sticky top-0 z-40">
        <div className="flex items-center gap-3">
          <button
            onClick={() => setIsSidebarOpen(true)}
            className="text-white hover:text-[#5fd18a] focus:outline-none p-1 cursor-pointer"
            aria-label="Open Sidebar"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>
          <Image
            src="/ALETHIA.png"
            alt="Alethia Logo"
            width={24}
            height={24}
            className="h-6 w-auto object-contain rounded-[2px]"
          />
          <span className="font-heading font-bold text-[14px] tracking-[0.1em] text-white">ALETHIA</span>
        </div>
        <div className="text-[10px] tracking-[0.06em] text-[#8a908c] font-semibold font-heading">
          AGENCY PORTAL
        </div>
      </div>

      {/* SIDEBAR BACKDROP */}
      {isSidebarOpen && (
        <div
          onClick={() => setIsSidebarOpen(false)}
          className="lg:hidden fixed inset-0 z-45 bg-black/60 backdrop-blur-xs"
        />
      )}

      {/* SIDEBAR */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-[230px] bg-[#0d1210] text-[#F8F9FA] p-5 flex flex-col gap-1 transition-transform duration-250 ease-in-out lg:static lg:translate-x-0 ${
          isSidebarOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex items-center justify-between pb-5 border-b border-[#ffffff14]">
          <Link href="/" className="flex items-center gap-2.5">
            <Image
              src="/ALETHIA.png"
              alt="Alethia Logo"
              width={28}
              height={28}
              className="h-7 w-auto object-contain shrink-0 rounded-[2px]"
            />
            <div className="leading-snug">
              <div className="font-heading font-bold text-[14px] tracking-[0.1em] text-white">
                ALETHIA
              </div>
              <div className="text-[9.5px] tracking-[0.08em] text-[#8a908c]">
                AGENCY ADMIN PORTAL
              </div>
            </div>
          </Link>
          <button
            onClick={() => setIsSidebarOpen(false)}
            className="lg:hidden text-[#8a908c] hover:text-white focus:outline-none text-xl p-1 cursor-pointer"
          >
            &times;
          </button>
        </div>

        <div className="mt-6 space-y-1">
          {[
            { id: "dashboard", code: "AGY-01", label: "Compliance Dashboard" },
            { id: "roster", code: "AGY-02", label: "Roster Management" },
            { id: "registry", code: "AGY-03", label: "Certificate Registry" },
            { id: "analytics", code: "AGY-04", label: "Agency Analytics" },
          ].map((item) => (
            <button
              key={item.id}
              onClick={() => {
                setTab(item.id as AgencyTab);
                setIsSidebarOpen(false);
              }}
              className={`w-full text-left p-3 rounded-[2px] font-heading font-semibold text-[13px] border-l-2 transition-all cursor-pointer ${
                tab === item.id
                  ? "bg-[#1B733922] border-[#1B7339] text-[#F8F9FA]"
                  : "bg-transparent border-transparent text-[#a7ada9] hover:text-white hover:bg-white/5"
              }`}
            >
              <div className="text-[10.5px] tracking-[0.08em] text-[#5fd18a]">
                {item.code}
              </div>
              <div className="mt-0.5">{item.label}</div>
            </button>
          ))}
        </div>

        <div className="mt-auto pt-4 border-t border-[#ffffff14] space-y-3">
          <div className="text-[10px] tracking-[0.06em] text-[#5fd18a] bg-[#1B733922] border border-[#1B733955] p-2.5 rounded-[2px] leading-relaxed">
            CLINICAL FIREWALL ACTIVE &mdash; no diagnoses, transcripts, or survey data are accessible to this role.
          </div>
          <div className="text-[11px] text-[#5c635e] leading-relaxed">
            Cmdr. B. Suleiman<br />
            role: <span className="text-[#8a908c]">AGENCY_ADMIN</span><br />
            NPF Lagos Command
          </div>
        </div>
      </aside>

      {/* MAIN CONTENT */}
      <main className="flex-1 min-w-0 relative">
        {/* ============ AGY-01: COMMAND COMPLIANCE DASHBOARD ============ */}
        {tab === "dashboard" && (
          <div className="p-8 lg:p-10">
            <div className="flex justify-between items-start flex-wrap gap-4">
              <div>
                <div className="text-[11px] tracking-[0.16em] text-[#1B7339] font-semibold font-heading uppercase">
                  AGY-01 &middot; COMMAND COMPLIANCE DASHBOARD
                </div>
                <h1 className="font-heading font-bold text-3xl text-[#121814] mt-2 tracking-[-0.01em]">
                  Force Readiness
                </h1>
              </div>
              <div className="flex gap-2.5">
                <button
                  onClick={() => {
                    setTab("roster");
                    setShowImport(true);
                  }}
                  className="bg-transparent border border-[#c9cdca] hover:border-[#121814] text-[#121814] px-4 py-2.5 rounded-[2px] text-[13px] font-semibold transition-colors cursor-pointer"
                >
                  Onboard New Cohort
                </button>
                <button
                  onClick={() =>
                    setToast("Roster compliance report exported (CSV) — administrative fields only.")
                  }
                  className="bg-[#121814] hover:bg-black text-white px-4 py-2.5 rounded-[2px] text-[13px] font-semibold transition-colors cursor-pointer"
                >
                  Export Compliance CSV
                </button>
              </div>
            </div>

            {/* Stat Band */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-[1px] bg-[#e2e5e3] border border-[#e2e5e3] rounded-[3px] overflow-hidden mt-6">
              <div className="bg-white p-4.5">
                <div className="font-heading font-bold text-3xl text-[#121814]">340</div>
                <div className="text-[12px] text-[#6a716c] mt-1">Total Roster Size</div>
              </div>
              <div className="bg-white p-4.5">
                <div className="font-heading font-bold text-3xl text-[#1B7339]">290 &middot; 85%</div>
                <div className="text-[12px] text-[#6a716c] mt-1">Active Valid Certificates</div>
              </div>
              <div className="bg-white p-4.5">
                <div className="font-heading font-bold text-3xl text-[#b8791f]">32</div>
                <div className="text-[12px] text-[#6a716c] mt-1">Pending Re-Certifications</div>
              </div>
              <div className="bg-white p-4.5">
                <div className="font-heading font-bold text-3xl text-[#b83a2f]">18</div>
                <div className="text-[12px] text-[#6a716c] mt-1">Duty Restricted / Unfit</div>
              </div>
            </div>

            {/* Visual Charts Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mt-6">
              {/* Readiness Donut Card */}
              <div className="lg:col-span-5 bg-white border border-[#e2e5e3] rounded-[4px] p-6 shadow-sm">
                <div className="font-heading font-semibold text-[14px] text-[#121814] mb-4">
                  Force Readiness Distribution
                </div>

                <div className="flex items-center gap-6">
                  <div
                    className="w-36 h-36 rounded-full shrink-0 flex items-center justify-center shadow-inner"
                    style={{ background: donutGradient }}
                  >
                    <div className="w-24 h-24 rounded-full bg-white flex flex-col items-center justify-center">
                      <div className="font-heading font-bold text-2xl text-[#1B7339]">
                        {fitPct}%
                      </div>
                      <div className="text-[10px] text-[#8a908c]">fit for duty</div>
                    </div>
                  </div>

                  <div className="flex-1 space-y-2.5 text-[12.5px]">
                    <div className="flex justify-between items-center">
                      <span className="flex items-center gap-2">
                        <span className="w-2.5 h-2.5 bg-[#1B7339] rounded-[2px]" /> Fit
                      </span>
                      <span className="font-semibold">{fitCount}</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="flex items-center gap-2">
                        <span className="w-2.5 h-2.5 bg-[#5fd18a] rounded-[2px]" /> Fit with Monitoring
                      </span>
                      <span className="font-semibold">{monitorCount}</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="flex items-center gap-2">
                        <span className="w-2.5 h-2.5 bg-[#b8791f] rounded-[2px]" /> Restricted
                      </span>
                      <span className="font-semibold">{restrictedCount}</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="flex items-center gap-2">
                        <span className="w-2.5 h-2.5 bg-[#b83a2f] rounded-[2px]" /> Expired / Pending
                      </span>
                      <span className="font-semibold">{pendingCount}</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Renewal Forecast Card */}
              <div className="lg:col-span-7 bg-white border border-[#e2e5e3] rounded-[4px] p-6 shadow-sm">
                <div className="font-heading font-semibold text-[14px] text-[#121814] mb-4">
                  30–60–90 Day Renewal Forecast
                </div>

                <div className="flex items-end gap-6 h-36 pt-4">
                  {[
                    { label: "≤30 days", count: 14, barH: 120, color: "#b83a2f" },
                    { label: "≤60 days", count: 9, barH: 78, color: "#b8791f" },
                    { label: "≤90 days", count: 6, barH: 52, color: "#1B7339" },
                  ].map((f, idx) => (
                    <div key={idx} className="flex-1 flex flex-col items-center justify-end h-full">
                      <div
                        className="font-heading font-bold text-base mb-2"
                        style={{ color: f.color }}
                      >
                        {f.count}
                      </div>
                      <div
                        className="w-full rounded-t-[2px]"
                        style={{ height: `${f.barH}px`, backgroundColor: f.color }}
                      />
                      <div className="text-[11.5px] text-[#6a716c] mt-2">{f.label}</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ============ AGY-02: ROSTER MANAGEMENT ============ */}
        {tab === "roster" && (
          <div className="p-8 lg:p-10">
            <div className="flex justify-between items-start flex-wrap gap-4">
              <div>
                <div className="text-[11px] tracking-[0.16em] text-[#1B7339] font-semibold font-heading uppercase">
                  AGY-02 &middot; ROSTER MANAGEMENT &amp; COHORT ONBOARDING
                </div>
                <h1 className="font-heading font-bold text-3xl text-[#121814] mt-2 tracking-[-0.01em]">
                  Officer Roster
                </h1>
              </div>

              <div className="flex gap-2.5 flex-wrap">
                <button
                  onClick={() => setShowReferralModal(true)}
                  className="bg-[#b8791f15] border border-[#b8791f66] text-[#8a5712] hover:bg-[#b8791f25] px-4 py-2.5 rounded-[2px] text-[13px] font-semibold transition-colors cursor-pointer"
                >
                  + Submit For-Cause / Incident Referral
                </button>
                <button
                  onClick={() => setShowImport(true)}
                  className="bg-transparent border border-[#c9cdca] hover:border-[#121814] text-[#121814] px-4 py-2.5 rounded-[2px] text-[13px] font-semibold transition-colors cursor-pointer"
                >
                  Import Cohort (CSV)
                </button>
                <button
                  onClick={handleGenerateVouchers}
                  disabled={!selectedCount}
                  className={`px-4 py-2.5 rounded-[2px] text-[13px] font-semibold text-white transition-colors ${
                    selectedCount
                      ? "bg-[#1B7339] hover:bg-[#12562b] cursor-pointer"
                      : "bg-[#c9cdca] cursor-not-allowed"
                  }`}
                >
                  Generate Vouchers ({selectedCount})
                </button>
              </div>
            </div>

            {/* Action Required Alert Banner if any officer has UNSET track */}
            {roster.some((o) => o.assignmentTrack === "UNSET") && (
              <div className="mt-5 p-4 bg-[#b83a2f12] border border-[#b83a2f66] rounded-[4px] flex items-center justify-between flex-wrap gap-3">
                <div className="flex items-center gap-3">
                  <span className="text-xl">⚠️</span>
                  <div>
                    <div className="font-heading font-bold text-[14px] text-[#b83a2f]">
                      Action Required: Unset Assignment Tracks Detected
                    </div>
                    <div className="text-[12.5px] text-[#6a716c] mt-0.5">
                      {roster.filter((o) => o.assignmentTrack === "UNSET").length} officer(s) on your roster have no assigned post track. Officers with unset tracks are strictly blocked from starting fitness assessments.
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setRoster((prev) =>
                      prev.map((o) => (o.assignmentTrack === "UNSET" ? { ...o, assignmentTrack: "FIELD" } : o))
                    );
                    setToast("All UNSET officers updated to FIELD track (default posting).");
                  }}
                  className="bg-[#b83a2f] hover:bg-[#a12f25] text-white px-4 py-2 rounded-[2px] text-[12.5px] font-semibold cursor-pointer"
                >
                  Quick-Assign FIELD to Unset
                </button>
              </div>
            )}

            {/* Roster Controls */}
            <div className="flex justify-between items-center mt-6 flex-wrap gap-4">
              <div className="flex items-center gap-3">
                <span className="text-[13px] text-[#6a716c] font-medium">Filter Track:</span>
                <div className="flex gap-1 bg-[#e2e5e3] p-1 rounded-[3px]">
                  {["ALL", "FIELD", "DESK", "DUAL", "UNSET"].map((tr) => (
                    <button
                      key={tr}
                      type="button"
                      onClick={() => setToast(`Filtering roster by track: ${tr}`)}
                      className="px-2.5 py-1 text-[11px] font-heading font-bold rounded-[2px] hover:bg-white cursor-pointer uppercase text-[#121814]"
                    >
                      {tr}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center gap-2">
                <select
                  disabled={!selectedCount}
                  onChange={(e) => {
                    const newTrack = e.target.value as "FIELD" | "DESK" | "DUAL";
                    if (!newTrack) return;
                    setRoster((prev) =>
                      prev.map((o) => (rosterChecked[o.badge] ? { ...o, assignmentTrack: newTrack } : o))
                    );
                    setToast(`Updated ${selectedCount} officer(s) to ${newTrack} track.`);
                  }}
                  className={`border rounded-[2px] px-3 py-2 text-[12.5px] font-semibold focus:outline-none ${
                    selectedCount ? "bg-white border-[#1B7339] text-[#121814] cursor-pointer" : "bg-[#f4f6f5] border-[#c9cdca] text-[#8a908c] cursor-not-allowed"
                  }`}
                >
                  <option value="">Bulk Set Track ({selectedCount} Selected)...</option>
                  <option value="FIELD">Set Track: FIELD (Checkpoint / Patrol)</option>
                  <option value="DESK">Set Track: DESK (Custody / Admin)</option>
                  <option value="DUAL">Set Track: DUAL (Rotational / Spanning)</option>
                </select>

                <button
                  disabled={!selectedCount}
                  onClick={() =>
                    setToast(`Generated ${selectedCount} evaluation vouchers with assigned track tokens.`)
                  }
                  className={`px-4.5 py-2.5 rounded-[2px] text-[13px] font-semibold text-white transition-colors ${
                    selectedCount
                      ? "bg-[#1B7339] hover:bg-[#12562b] cursor-pointer"
                      : "bg-[#c9cdca] cursor-not-allowed"
                  }`}
                >
                  Generate Vouchers ({selectedCount})
                </button>
              </div>
            </div>

            {/* Roster Table */}
            <div className="bg-white border border-[#e2e5e3] rounded-[4px] mt-4 overflow-hidden shadow-sm">
              <div className="grid grid-cols-12 gap-2 px-5 py-3 border-b border-[#e2e5e3] text-[11px] font-semibold tracking-wider text-[#6a716c] uppercase">
                <div className="col-span-1">SELECT</div>
                <div className="col-span-3">OFFICER</div>
                <div className="col-span-2">BADGE NO.</div>
                <div className="col-span-2">RANK / UNIT</div>
                <div className="col-span-2">ASSIGNMENT TRACK</div>
                <div className="col-span-2 text-right">FIREARM AUTH</div>
              </div>

              {roster.map((o) => (
                <div
                  key={o.badge}
                  className="grid grid-cols-12 gap-2 px-5 py-3.5 border-b border-[#eef0ef] items-center text-[13px]"
                >
                  <div className="col-span-1">
                    <input
                      type="checkbox"
                      checked={!!rosterChecked[o.badge]}
                      onChange={() => handleToggleRoster(o.badge)}
                      className="accent-[#1B7339] w-4 h-4 cursor-pointer"
                    />
                  </div>
                  <div className="col-span-3 font-heading font-semibold text-[#121814]">
                    {o.name}
                  </div>
                  <div className="col-span-2 text-[#4a514c]">{o.badge}</div>
                  <div className="col-span-2 text-[#4a514c]">
                    <div className="font-medium text-[#121814]">{o.rank}</div>
                    <div className="text-[11px] text-[#8a908c]">{o.unit}</div>
                  </div>
                  <div className="col-span-2">
                    <select
                      value={o.assignmentTrack}
                      onChange={(e) => {
                        const newTr = e.target.value as "FIELD" | "DESK" | "DUAL" | "UNSET";
                        setRoster((prev) =>
                          prev.map((item) => (item.badge === o.badge ? { ...item, assignmentTrack: newTr } : item))
                        );
                        setToast(`Updated ${o.name} assignment track to ${newTr}.`);
                      }}
                      className={`text-[11px] font-bold px-2 py-1 rounded-[2px] border cursor-pointer focus:outline-none ${
                        o.assignmentTrack === "FIELD"
                          ? "bg-[#1B733918] text-[#1B7339] border-[#1B733955]"
                          : o.assignmentTrack === "DESK"
                          ? "bg-[#2563eb18] text-[#2563eb] border-[#2563eb55]"
                          : o.assignmentTrack === "DUAL"
                          ? "bg-[#d9770618] text-[#d97706] border-[#d9770655]"
                          : "bg-[#b83a2f18] text-[#b83a2f] border-[#b83a2f55]"
                      }`}
                    >
                      <option value="FIELD">🛡️ FIELD</option>
                      <option value="DESK">🏢 DESK</option>
                      <option value="DUAL">🔄 DUAL</option>
                      <option value="UNSET">⛔ UNSET (BLOCK)</option>
                    </select>
                  </div>
                  <div className="col-span-2 text-right">
                    <button
                      onClick={() => handleToggleFirearm(o.badge)}
                      className="px-2.5 py-1 text-[11.5px] font-semibold rounded-[2px] border cursor-pointer transition-colors"
                      style={{
                        backgroundColor: o.firearm ? "#1B733912" : "#f8f9fa",
                        color: o.firearm ? "#1B7339" : "#8a908c",
                        borderColor: o.firearm ? "#1B733955" : "#c9cdca",
                      }}
                    >
                      {o.firearm ? "AUTHORIZED" : "NOT AUTH"}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ============ AGY-03: CERTIFICATE REGISTRY ============ */}
        {tab === "registry" && (
          <div className="p-8 lg:p-10">
            <div className="text-[11px] tracking-[0.16em] text-[#1B7339] font-semibold font-heading uppercase">
              AGY-03 &middot; CERTIFICATE &amp; RENEWAL REGISTRY
            </div>
            <h1 className="font-heading font-bold text-3xl text-[#121814] mt-2 tracking-[-0.01em]">
              Certificate Registry
            </h1>

            {/* Filters */}
            <div className="flex gap-2.5 mt-6 flex-wrap">
              <input
                type="text"
                value={regSearch}
                onChange={(e) => setRegSearch(e.target.value)}
                placeholder="Search by officer name or badge number…"
                className="flex-1 min-w-[220px] bg-white border border-[#c9cdca] rounded-[2px] px-3.5 py-2.5 text-[13.5px] text-[#121814] focus:outline-none focus:border-[#1B7339]"
              />
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="bg-white border border-[#c9cdca] rounded-[2px] px-3.5 py-2.5 text-[13.5px] text-[#121814] cursor-pointer focus:outline-none focus:border-[#1B7339]"
              >
                <option value="ALL">All Statuses</option>
                <option value="FIT">Fit</option>
                <option value="RESTRICTED">Restricted</option>
                <option value="EXPIRED">Expired</option>
              </select>
            </div>

            {/* Registry Table */}
            <div className="bg-white border border-[#e2e5e3] rounded-[4px] mt-5 overflow-hidden shadow-sm">
              <div className="grid grid-cols-12 gap-2 px-5 py-3 border-b border-[#e2e5e3] text-[11px] font-semibold tracking-wider text-[#6a716c] uppercase">
                <div className="col-span-3">OFFICER</div>
                <div className="col-span-3">UNIT / RANK</div>
                <div className="col-span-2">STATUS</div>
                <div className="col-span-2">LIMITATIONS</div>
                <div className="col-span-2 text-right">EXPIRES / ACTION</div>
              </div>

              {filteredCerts.map((c) => {
                const style = STATUS_STYLE[c.status];
                return (
                  <div
                    key={c.badge}
                    className="grid grid-cols-12 gap-2 px-5 py-4 border-b border-[#e2e5e3] items-center text-[13px]"
                  >
                    <div className="col-span-3">
                      <div className="font-heading font-semibold text-[#121814]">{c.name}</div>
                      <div className="text-[11.5px] text-[#8a908c]">{c.badge}</div>
                    </div>
                    <div className="col-span-3 text-[#4a514c]">
                      <div>{c.unit}</div>
                      <div className="text-[11.5px] text-[#8a908c]">{c.rank}</div>
                    </div>
                    <div className="col-span-2">
                      <span
                        className="text-[10.5px] font-bold tracking-wider px-2 py-1 rounded-[2px] uppercase font-heading"
                        style={{ backgroundColor: style.bg, color: style.color }}
                      >
                        {c.status}
                      </span>
                    </div>
                    <div className="col-span-2 text-[12.5px] text-[#4a514c] truncate">
                      {c.limitations}
                    </div>
                    <div className="col-span-2 text-right flex items-center justify-end gap-2.5">
                      <span
                        className="text-[12.5px]"
                        style={{ color: c.expSoon ? "#b83a2f" : "#4a514c" }}
                      >
                        {c.expires}
                      </span>
                      <button
                        onClick={() => {
                          setActiveCertBadge(c.badge);
                          setShowCert(true);
                        }}
                        className="bg-transparent border border-[#c9cdca] hover:border-[#121814] text-[#121814] px-2.5 py-1 rounded-[2px] text-[11.5px] font-semibold cursor-pointer transition-colors"
                      >
                        View PDF
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ============ AGY-04: AGGREGATED ANALYTICS ============ */}
        {tab === "analytics" && (
          <div className="p-8 lg:p-10">
            <div className="text-[11px] tracking-[0.16em] text-[#1B7339] font-semibold font-heading uppercase">
              AGY-04 &middot; AGGREGATED AGENCY ANALYTICS
            </div>
            <h1 className="font-heading font-bold text-3xl text-[#121814] mt-2 tracking-[-0.01em]">
              Command Analytics
            </h1>

            {/* Privacy Alert */}
            <div className="mt-4 flex items-start gap-2.5 bg-[#1B733910] border border-[#1B733945] px-4 py-3 rounded-[2px]">
              <span className="font-heading font-bold text-[#1B7339]">ⓘ</span>
              <span className="text-[12.5px] text-[#155e2e] leading-relaxed">
                Small-group privacy threshold enforced: breakdowns for any unit with fewer than 10 officers (N &lt; 10) are automatically suppressed to prevent re-identification.
              </span>
            </div>

            {/* Command Readiness Matrix */}
            <div className="bg-white border border-[#e2e5e3] rounded-[4px] p-6 mt-5 shadow-sm">
              <div className="font-heading font-semibold text-[14px] text-[#121814] mb-4">
                Command Readiness Matrix
              </div>

              <div className="space-y-3.5">
                {COMMAND_MATRIX.map((cm, idx) => (
                  <div key={idx}>
                    <div className="flex justify-between text-[12.5px] mb-1.5">
                      <span className="font-semibold text-[#121814]">{cm.command}</span>
                      <span
                        className="font-semibold"
                        style={{ color: cm.suppressed ? "#8a908c" : "#1B7339" }}
                      >
                        {cm.suppressed ? "Suppressed (N<10)" : `${cm.pct}%`}
                      </span>
                    </div>

                    {cm.suppressed ? (
                      <div className="h-4 rounded-[2px] bg-[repeating-linear-gradient(45deg,#eef0ef,#eef0ef_6px,#f8f9fa_6px,#f8f9fa_12px)] border border-[#e2e5e3]" />
                    ) : (
                      <div className="h-4 rounded-[2px] bg-[#eef0ef] overflow-hidden">
                        <div
                          style={{ width: `${cm.pct}%` }}
                          className="h-full bg-[#1B7339]"
                        />
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* Stress Trend Indicators */}
            <div className="bg-white border border-[#e2e5e3] rounded-[4px] p-6 mt-5 shadow-sm">
              <div className="font-heading font-semibold text-[14px] text-[#121814]">
                Aggregated Stress Trend Indicators
              </div>
              <div className="text-[12px] text-[#8a908c] mt-0.5 mb-4">
                Anonymized agency-level longitudinal signal — no individual records.
              </div>

              <div className="flex items-end gap-2.5 h-32">
                {["J", "F", "M", "A", "M", "J", "J", "A", "S", "O", "N", "D"].map((monthLabel, i) => {
                  const h = 30 + Math.round(Math.abs(Math.sin(i * 0.6)) * 55);
                  const barColor = h > 70 ? "#b8791f" : "#1B7339";
                  return (
                    <div key={i} className="flex-1 flex flex-col items-center gap-1.5">
                      <div
                        className="w-full rounded-t-[2px]"
                        style={{ height: `${h}px`, backgroundColor: barColor }}
                      />
                      <span className="text-[9.5px] text-[#8a908c]">{monthLabel}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </main>

      {/* COHORT IMPORT DRAWER */}
      {showImport && (
        <div className="fixed inset-0 z-40 flex justify-end">
          <div
            onClick={() => setShowImport(false)}
            className="absolute inset-0 bg-[#12181466] backdrop-blur-xs"
          />
          <div className="relative w-full max-w-md bg-white border-l border-[#e2e5e3] p-7 overflow-y-auto z-50 text-[#121814] shadow-2xl flex flex-col justify-between animate-rise">
            <div>
              <div className="text-[11px] tracking-[0.16em] text-[#1B7339] font-semibold font-heading uppercase">
                COHORT IMPORT
              </div>
              <h2 className="font-heading font-bold text-xl mt-2 mb-5">
                Import Officer Roster
              </h2>

              <div className="border-2 border-dashed border-[#c9cdca] rounded-[3px] p-8 text-center bg-[#f8f9fa]">
                <div className="font-heading font-semibold text-[14px] text-[#4a514c]">
                  Drop CSV file here
                </div>
                <div className="text-[12px] text-[#8a908c] mt-1">
                  or click to browse &bull; roster_cohort.csv
                </div>
              </div>

              <div className="mt-5">
                <div className="text-[11px] tracking-[0.1em] text-[#6a716c] font-semibold uppercase mb-2">
                  FIELD MAPPING
                </div>
                <div className="space-y-1.5">
                  {FIELD_MAPPINGS.map((fm, idx) => (
                    <div
                      key={idx}
                      className="flex items-center justify-between py-2 border-b border-[#eef0ef] text-[13px]"
                    >
                      <span className="text-[#8a908c] font-mono">{fm.csvCol}</span>
                      <span className="text-[#c9cdca]">&rarr;</span>
                      <span className="font-semibold text-right flex-1">{fm.field}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="mt-5">
                <div className="text-[11px] tracking-[0.1em] text-[#6a716c] font-semibold uppercase mb-2">
                  VALIDATION LOG
                </div>
                <div className="bg-[#b8791f10] border border-[#b8791f45] rounded-[2px] p-3 space-y-1">
                  {VALIDATION_ERRORS.map((ve, idx) => (
                    <div key={idx} className="text-[12px] text-[#7a5416]">
                      Row {ve.row}: {ve.msg}
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="sticky bottom-0 pt-4 bg-white border-t border-[#e2e5e3] flex justify-end gap-2.5 mt-6">
              <button
                onClick={() => setShowImport(false)}
                className="bg-transparent border border-[#c9cdca] text-[#121814] px-4 py-2.5 rounded-[2px] text-[13px] font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  setShowImport(false);
                  setToast("61 officers imported to roster.");
                }}
                className="bg-[#1B7339] hover:bg-[#12562b] text-white px-5 py-2.5 rounded-[2px] text-[13px] font-semibold cursor-pointer transition-colors"
              >
                Import 61 Valid Rows
              </button>
            </div>
          </div>
        </div>
      )}

      {/* OFFICIAL CERTIFICATE MODAL */}
      {showCert && activeCert && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#12181480] backdrop-blur-xs">
          <div className="bg-white rounded-[4px] border border-[#e2e5e3] max-w-lg w-full p-6 text-[#121814] shadow-2xl animate-rise max-h-[88vh] overflow-y-auto">
            <div className="flex justify-between items-center pb-4 border-b border-[#e2e5e3]">
              <h2 className="font-heading font-bold text-base">
                Official Fitness Certificate
              </h2>
              <button
                onClick={() => setShowCert(false)}
                className="text-[#6a716c] hover:text-[#121814] text-xl cursor-pointer bg-transparent border-none"
              >
                &times;
              </button>
            </div>

            <div className="p-6">
              <div className="border border-[#e2e5e3] rounded-[3px] p-6 text-center">
                <Image
                  src="/ALETHIA.png"
                  alt="Alethia Logo"
                  width={42}
                  height={42}
                  className="mx-auto mb-3 block h-10 w-auto object-contain rounded-[2px]"
                />
                <div className="font-heading font-bold tracking-[0.14em] text-[14px]">
                  ALETHIA
                </div>
                <div className="text-[10px] text-[#8a908c] tracking-[0.08em] mt-0.5">
                  PSYCHIATRIC FITNESS-FOR-DUTY CERTIFICATE
                </div>
                <div className="h-px bg-[#e2e5e3] my-4" />
                <div className="font-heading font-bold text-xl">{activeCert.name}</div>
                <div className="text-[13px] text-[#6a716c] mt-1">
                  {activeCert.rank} &bull; {activeCert.unit} &bull; {activeCert.badge}
                </div>
                <div className="mt-4 inline-block">
                  <span
                    className="text-[12px] font-bold px-4 py-2 rounded-[2px] uppercase font-heading"
                    style={{
                      backgroundColor: STATUS_STYLE[activeCert.status].bg,
                      color: STATUS_STYLE[activeCert.status].color,
                    }}
                  >
                    {activeCert.status}
                  </span>
                </div>
                <div className="text-[12.5px] text-[#4a514c] mt-4">
                  Limitations: {activeCert.limitations}
                </div>
                <div className="text-[12px] text-[#8a908c] mt-2">
                  Issued {activeCert.issued} &bull; Expires {activeCert.expires}
                </div>
                <div className="text-[11px] text-[#8a908c] mt-4 font-mono tracking-wider">
                  VERIFY: alethia.ng/verify/{activeCert.badge}
                </div>
              </div>

              {(activeCert.status === "EXPIRED" || activeCert.status === "RESTRICTED") && (
                <button
                  onClick={() => {
                    setShowCert(false);
                    setToast("Re-assessment scheduling request sent to CBT center.");
                  }}
                  className="w-full mt-4 bg-[#1B7339] hover:bg-[#12562b] text-white p-3 rounded-[2px] font-semibold text-[13.5px] cursor-pointer transition-colors"
                >
                  Schedule Re-Assessment at CBT Center
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* FOR-CAUSE / POST-INCIDENT REFERRAL MODAL */}
      {showReferralModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#12181480] backdrop-blur-xs">
          <div className="bg-white rounded-[4px] border border-[#e2e5e3] max-w-lg w-full p-7 text-[#121814] shadow-2xl animate-rise">
            <div className="flex justify-between items-center pb-3 border-b border-[#e2e5e3]">
              <div className="font-heading font-bold text-lg text-[#121814]">
                Submit For-Cause / Incident Referral
              </div>
              <button
                onClick={() => setShowReferralModal(false)}
                className="text-[#6a716c] hover:text-[#121814] text-xl cursor-pointer bg-transparent border-none"
              >
                &times;
              </button>
            </div>

            <div className="mt-4 space-y-4 text-[13.5px]">
              <div>
                <label className="block text-[11.5px] font-semibold text-[#6a716c] uppercase mb-1">
                  Referral Type
                </label>
                <select
                  value={refType}
                  onChange={(e) => setRefType(e.target.value as "FOR_CAUSE" | "POST_INCIDENT")}
                  className="w-full bg-[#f8f9fa] border border-[#c9cdca] rounded-[2px] p-2.5 font-medium"
                >
                  <option value="FOR_CAUSE">For-Cause Referral (Supervisor Report)</option>
                  <option value="POST_INCIDENT">Post-Incident Mandatory Assessment (Use-of-Force)</option>
                </select>
              </div>

              <div>
                <label className="block text-[11.5px] font-semibold text-[#6a716c] uppercase mb-1">
                  Select Officer
                </label>
                <select
                  value={refOfficerBadge}
                  onChange={(e) => setRefOfficerBadge(e.target.value)}
                  className="w-full bg-[#f8f9fa] border border-[#c9cdca] rounded-[2px] p-2.5 font-medium"
                >
                  <option value="">-- Choose Officer from Roster --</option>
                  {roster.map((o) => (
                    <option key={o.badge} value={o.badge}>
                      {o.name} ({o.badge} &middot; {o.rank})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11.5px] font-semibold text-[#6a716c] uppercase mb-1">
                  Documented Objective Concern (Agency Context)
                </label>
                <textarea
                  value={refConcern}
                  onChange={(e) => setRefConcern(e.target.value)}
                  placeholder="Provide documented objective evidence prompting referral (e.g. documented firearm discharge, supervisor incident report)..."
                  className="w-full bg-[#f8f9fa] border border-[#c9cdca] rounded-[2px] p-3 min-h-[90px] text-[13px] focus:outline-none focus:border-[#1B7339]"
                />
                <span className="text-[11px] text-[#8a908c] mt-1 block">
                  Notice: Text is entered by agency only. System never infers clinical diagnosis or generates item text.
                </span>
              </div>
            </div>

            <div className="flex justify-end gap-3 mt-6 pt-4 border-t border-[#e2e5e3]">
              <button
                onClick={() => setShowReferralModal(false)}
                className="bg-transparent border border-[#c9cdca] text-[#121814] px-4 py-2 rounded-[2px] font-semibold text-[13px] cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  if (!refOfficerBadge || refConcern.length < 10) return;
                  setShowReferralModal(false);
                  setRefConcern("");
                  setToast("Referral submitted. Routed to Psychiatrist for Module Approval.");
                }}
                disabled={!refOfficerBadge || refConcern.length < 10}
                className={`px-5 py-2 rounded-[2px] font-semibold text-[13px] text-white transition-colors ${
                  refOfficerBadge && refConcern.length >= 10
                    ? "bg-[#1B7339] hover:bg-[#12562b] cursor-pointer"
                    : "bg-[#c9cdca] cursor-not-allowed"
                }`}
              >
                Submit Referral to Clinical Panel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* FLOATING TOAST */}
      {toast && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 bg-[#121814] text-white px-6 py-3.5 rounded-[2px] text-[13px] font-medium shadow-2xl z-50 animate-rise">
          {toast}
        </div>
      )}
    </div>
  );
}
