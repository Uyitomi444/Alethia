"use client";

import Link from "next/link";
import Image from "next/image";
import React, { useState, useEffect } from "react";

import { ALL_SJT_ITEMS } from "@/lib/clinical/sjtData";

type LeadTab = "dashboard" | "sjt" | "calibration" | "reassign" | "consultqueue";

interface Clinician {
  id: string;
  name: string;
  active: number;
  max: number;
}

const CLINICIANS: Clinician[] = [
  { id: "d1", name: "Dr. A. Balogun", active: 4, max: 10 },
  { id: "d2", name: "Dr. S. Yakubu", active: 9, max: 10 },
  { id: "d3", name: "Dr. R. Chukwu", active: 6, max: 10 },
  { id: "d4", name: "Dr. F. Nwosu", active: 2, max: 10 },
];

interface SlaCase {
  ticket: string;
  clinician: string;
  slaMins: number;
  bucket: "u12" | "u24" | "o48";
}

const SLA_CASES: SlaCase[] = [
  { ticket: "PSY-2026-0417", clinician: "Dr. A. Balogun", slaMins: 38, bucket: "u12" },
  { ticket: "PSY-2026-0421", clinician: "Dr. S. Yakubu", slaMins: 52, bucket: "u12" },
  { ticket: "PSY-2026-0412", clinician: "Dr. R. Chukwu", slaMins: 210, bucket: "u24" },
  { ticket: "PSY-2026-0405", clinician: "Dr. F. Nwosu", slaMins: 1380, bucket: "o48" },
];

interface ConsultRequest {
  ticket: string;
  requester: string;
  focus: string;
  date: string;
  status: "PENDING" | "COMPLETED";
  note: string;
}

const CONSULT_QUEUE: ConsultRequest[] = [
  {
    ticket: "PSY-2026-0417",
    requester: "Dr. A. Balogun",
    focus: "Anger/Aggression",
    date: "22 Jul, 09:10",
    status: "PENDING",
    note: "AI flagged a hard risk trigger on Anger/Aggression from a firearm-misuse admission, but corroborating collateral suggests non-duty context. Would value a second read on restriction scope.",
  },
  {
    ticket: "PSY-2026-0399",
    requester: "Dr. F. Nwosu",
    focus: "Substance Misuse Threshold",
    date: "21 Jul, 15:40",
    status: "PENDING",
    note: "Subject reports occasional off-duty use; unclear whether this crosses our dependence threshold given inconsistent self-report vs. collateral.",
  },
];

const SLA_ALERTS = [
  { text: "PSY-2026-0417 breaches SLA in 38 minutes — Dr. A. Balogun", color: "#b83a2f" },
  { text: "PSY-2026-0421 approaching 12h threshold — Dr. S. Yakubu", color: "#b8791f" },
  { text: "PSY-2026-0388 completed within target — Dr. R. Chukwu", color: "#1B7339" },
];

interface CalibrationRow {
  name: string;
  license: string;
  reviewed: number;
  overrides: number;
  domains: string;
}

const CALIBRATION_DATA: CalibrationRow[] = [
  { name: "Dr. A. Balogun", license: "MDCN-88213", reviewed: 142, overrides: 20, domains: "Impulse Control, Sleep" },
  { name: "Dr. S. Yakubu", license: "MDCN-77042", reviewed: 198, overrides: 8, domains: "Substance Use" },
  { name: "Dr. R. Chukwu", license: "MDCN-90115", reviewed: 87, overrides: 26, domains: "Anger/Aggression" },
  { name: "Dr. F. Nwosu", license: "MDCN-65390", reviewed: 110, overrides: 5, domains: "Judgment" },
];

const OVERRIDE_LOGS: Record<string, { ticket: string; date: string; domain: string; determination: string; rationale: string }[]> = {
  "Dr. A. Balogun": [
    {
      ticket: "PSY-2026-0301",
      date: "12 Jun 2026",
      domain: "Impulse Control — HIGH",
      determination: "FIT WITH MONITORING",
      rationale: "Isolated incident during acute personal stressor, not duty-related; reviewed full transcript, no recurrence pattern found.",
    },
    {
      ticket: "PSY-2026-0288",
      date: "02 May 2026",
      domain: "Sleep/Wellbeing — HIGH",
      determination: "FIT",
      rationale: "Sleep deficit resolved per follow-up collateral from unit medic; no functional impairment reported over 60 days.",
    },
  ],
  "Dr. S. Yakubu": [
    {
      ticket: "PSY-2026-0270",
      date: "18 Apr 2026",
      domain: "Substance Use — MODERATE",
      determination: "FIT",
      rationale: "Single social-context admission, corroborated as non-recurring by collateral records.",
    },
  ],
  "Dr. R. Chukwu": [
    {
      ticket: "PSY-2026-0417",
      date: "22 Jul 2026",
      domain: "Anger/Aggression — HIGH",
      determination: "FIT",
      rationale: "Under review.",
    },
  ],
  "Dr. F. Nwosu": [
    {
      ticket: "PSY-2026-0250",
      date: "10 Mar 2026",
      domain: "Judgment — MODERATE",
      determination: "FIT",
      rationale: "Judgment lapse tied to a single high-stress deployment, since addressed via unit debrief.",
    },
  ],
};

interface BacklogItem {
  ticket: string;
  type: string;
  original: string;
  status: string;
}

const BACKLOG_CASES: BacklogItem[] = [
  { ticket: "PSY-2026-0430", type: "INITIAL", original: "Unassigned", status: "Backlogged" },
  { ticket: "PSY-2026-0429", type: "RENEWAL", original: "Dr. F. Nwosu", status: "Delayed" },
  { ticket: "PSY-2026-0405", type: "APPEAL", original: "Dr. A. Balogun", status: "Backlogged" },
  { ticket: "PSY-2026-0428", type: "INITIAL", original: "Unassigned", status: "Backlogged" },
];

const READONLY_SURVEY = [
  {
    name: "Emotional Regulation",
    items: [
      { q: "I feel in control of my reactions under stress.", a: "Agree" },
      { q: "I have felt overwhelmed in the past 30 days.", a: "Sometimes" },
    ],
  },
  {
    name: "Substance Use",
    items: [
      { q: "I use alcohol to cope with work stress.", a: "Rarely" },
      { q: "Frequency of alcohol use, past 30 days.", a: "2 times" },
    ],
  },
];

export default function ClinicalLeadPortalPage() {
  const [tab, setTab] = useState<LeadTab>("dashboard");
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  // Dashboard SLA filter state
  const [slaFilter, setSlaFilter] = useState<"u12" | "u24" | "o48" | null>(null);

  // SJT Set Filter State
  const [sjtSetFilter, setSjtSetFilter] = useState<string>("ALL");

  // Calibration Date Range & Override Log Modal State
  const [dateRange, setDateRange] = useState("30D");
  const [showOverrideLog, setShowOverrideLog] = useState(false);
  const [activeLogClinician, setActiveLogClinician] = useState<string | null>(null);

  // Reassignment State
  const [backlogChecked, setBacklogChecked] = useState<Record<string, boolean>>({});
  const [targetClinician, setTargetClinician] = useState("");
  const [reassignReason, setReassignReason] = useState("LEAVE");
  const [reassignError, setReassignError] = useState<string | null>(null);

  // Consultation Workspace State
  const [activeConsultTicket, setActiveConsultTicket] = useState<string | null>(null);
  const [consultAdvice, setConsultAdvice] = useState("");

  // Floating Toast State
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3200);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const handleToggleBacklog = (ticket: string) => {
    setBacklogChecked((prev) => ({ ...prev, [ticket]: !prev[ticket] }));
  };

  const handleReassignSelected = () => {
    if (!targetClinician) return;
    const selected = BACKLOG_CASES.filter((b) => backlogChecked[b.ticket]);
    if (selected.length === 0) return;

    const targetName = CLINICIANS.find((c) => c.id === targetClinician)?.name || "";
    const blocked = selected.find((b) => b.type === "APPEAL" && b.original === targetName);

    if (blocked) {
      setReassignError("Cannot assign appealed case to original reviewer (Enforced Rule 7.8).");
      return;
    }

    setReassignError(null);
    setBacklogChecked({});
    setTargetClinician("");
    setToast(`${selected.length} case(s) reassigned to ${targetName}.`);
  };

  const activeConsult = activeConsultTicket
    ? CONSULT_QUEUE.find((c) => c.ticket === activeConsultTicket)
    : null;

  const handleSubmitAdvice = () => {
    if (!consultAdvice.trim()) return;
    setActiveConsultTicket(null);
    setConsultAdvice("");
    setToast("Consultation advice submitted to attending psychiatrist.");
  };

  const filteredSlaCases = slaFilter
    ? SLA_CASES.filter((c) => c.bucket === slaFilter)
    : SLA_CASES;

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
          CLINICAL LEAD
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
                CLINICAL LEAD PORTAL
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
            { id: "dashboard", code: "LEAD-01", label: "Operations Dashboard" },
            { id: "sjt", code: "LEAD-01.5", label: "SJT Review & Approval Gate" },
            { id: "calibration", code: "LEAD-02", label: "Calibration Analytics" },
            { id: "reassign", code: "LEAD-03", label: "Reassignment Manager" },
            { id: "consultqueue", code: "LEAD-04", label: "Consultation Queue" },
          ].map((item) => (
            <button
              key={item.id}
              onClick={() => {
                setTab(item.id as LeadTab);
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

        <div className="mt-auto pt-4 border-t border-[#ffffff14] text-[11px] text-[#5c635e] leading-relaxed">
          Dr. N. Adekunle, MDCN<br />
          role: <span className="text-[#8a908c]">CLINICAL_LEAD</span><br />
          MFA verified
        </div>
      </aside>

      {/* MAIN CONTENT AREA */}
      <main className="flex-1 min-w-0 relative">
        {/* ============ LEAD-01: CLINICAL OPERATIONS DASHBOARD ============ */}
        {tab === "dashboard" && (
          <div className="p-8 lg:p-10">
            <div className="text-[11px] tracking-[0.16em] text-[#1B7339] font-semibold font-heading uppercase">
              LEAD-01 &middot; CLINICAL OPERATIONS DASHBOARD
            </div>
            <h1 className="font-heading font-bold text-3xl text-[#121814] mt-2 tracking-[-0.01em]">
              Team Overview
            </h1>

            {/* Top Metrics Grid */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-[1px] bg-[#e2e5e3] border border-[#e2e5e3] rounded-[3px] overflow-hidden mt-6">
              <div className="bg-white p-4.5">
                <div className="font-heading font-bold text-3xl text-[#121814]">47</div>
                <div className="text-[12px] text-[#6a716c] mt-1">Active Intake Volume</div>
              </div>
              <div className="bg-white p-4.5">
                <div className="font-heading font-bold text-3xl text-[#121814]">31/40</div>
                <div className="text-[12px] text-[#6a716c] mt-1">Team Review Capacity</div>
              </div>
              <div className="bg-white p-4.5">
                <div className="font-heading font-bold text-3xl text-[#b8791f]">6.4%</div>
                <div className="text-[12px] text-[#6a716c] mt-1">SLA Breach Rate</div>
              </div>
              <div className="bg-white p-4.5">
                <div className="font-heading font-bold text-3xl text-[#b83a2f]">59</div>
                <div className="text-[12px] text-[#6a716c] mt-1">Total Overrides Flagged</div>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mt-6">
              {/* Left Column: Workload Heatmap */}
              <div className="lg:col-span-7 bg-white border border-[#e2e5e3] rounded-[4px] p-6 shadow-sm">
                <div className="font-heading font-semibold text-[14px] text-[#121814] mb-4">
                  Workload &amp; Queue Heatmap
                </div>

                <div className="space-y-4">
                  {CLINICIANS.map((c) => {
                    const cases = SLA_CASES.filter((x) => x.clinician === c.name);
                    const u12 = cases.filter((x) => x.bucket === "u12").length;
                    const u24 = cases.filter((x) => x.bucket === "u24").length;
                    const o48 = cases.filter((x) => x.bucket === "o48").length;
                    const total = u12 + u24 + o48 || 1;

                    return (
                      <div
                        key={c.id}
                        onClick={() => setSlaFilter(u12 ? "u12" : u24 ? "u24" : "o48")}
                        className="cursor-pointer hover:bg-[#f8f9fa] p-2 rounded-[2px] transition-colors"
                      >
                        <div className="flex justify-between text-[12.5px] text-[#4a514c] mb-1.5">
                          <span className="font-semibold text-[#121814]">{c.name}</span>
                          <span>
                            {c.active} / {c.max} active
                          </span>
                        </div>
                        <div className="flex h-4 rounded-[2px] overflow-hidden bg-[#eef0ef]">
                          <div
                            style={{ width: `${Math.round((u12 / total) * 100)}%` }}
                            className="bg-[#1B7339]"
                          />
                          <div
                            style={{ width: `${Math.round((u24 / total) * 100)}%` }}
                            className="bg-[#b8791f]"
                          />
                          <div
                            style={{ width: `${Math.round((o48 / total) * 100)}%` }}
                            className="bg-[#b83a2f]"
                          />
                        </div>
                      </div>
                    );
                  })}

                  <div className="flex gap-4 mt-2 text-[11px] text-[#8a908c]">
                    <span className="flex items-center gap-1.5">
                      <span className="w-2 h-2 bg-[#1B7339]" /> &lt;12h SLA
                    </span>
                    <span className="flex items-center gap-1.5">
                      <span className="w-2 h-2 bg-[#b8791f]" /> &lt;24h SLA
                    </span>
                    <span className="flex items-center gap-1.5">
                      <span className="w-2 h-2 bg-[#b83a2f]" /> &gt;48h SLA
                    </span>
                  </div>
                </div>

                <div className="mt-6 pt-4 border-t border-[#e2e5e3]">
                  <div className="flex justify-between items-center mb-2.5">
                    <div className="font-heading font-semibold text-[13px] text-[#121814]">
                      Filtered SLA Cases {slaFilter ? `(${slaFilter})` : ""}
                    </div>
                    {slaFilter && (
                      <button
                        onClick={() => setSlaFilter(null)}
                        className="text-[#1B7339] text-[12px] font-semibold hover:underline bg-transparent border-none cursor-pointer"
                      >
                        Clear filter &times;
                      </button>
                    )}
                  </div>

                  <div className="space-y-1">
                    {filteredSlaCases.map((c, idx) => (
                      <div
                        key={idx}
                        className="flex justify-between py-2 border-b border-[#eef0ef] text-[13px]"
                      >
                        <span className="font-heading font-semibold text-[#121814]">
                          {c.ticket}
                        </span>
                        <span className="text-[#6a716c]">{c.clinician}</span>
                        <span
                          className="font-semibold font-heading"
                          style={{
                            color:
                              c.bucket === "u12"
                                ? "#b83a2f"
                                : c.bucket === "u24"
                                ? "#b8791f"
                                : "#4a514c",
                          }}
                        >
                          {c.slaMins < 60 ? `${c.slaMins}m left` : `${Math.floor(c.slaMins / 60)}h ${c.slaMins % 60}m left`}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Right Column: Pending Consults & Alerts */}
              <div className="lg:col-span-5 flex flex-col gap-4">
                <div className="bg-white border border-[#e2e5e3] rounded-[4px] p-5 shadow-sm">
                  <div className="font-heading font-semibold text-[13.5px] text-[#121814] mb-3">
                    Pending Consultation Requests
                  </div>
                  <div className="space-y-2">
                    {CONSULT_QUEUE.map((cr, idx) => (
                      <div
                        key={idx}
                        onClick={() => setTab("consultqueue")}
                        className="py-2.5 border-b border-[#eef0ef] cursor-pointer hover:bg-[#f8f9fa] transition-colors"
                      >
                        <div className="flex justify-between text-[13px]">
                          <span className="font-semibold text-[#121814]">{cr.ticket}</span>
                          <span className="text-[11.5px] text-[#8a908c]">{cr.date}</span>
                        </div>
                        <div className="text-[12px] text-[#6a716c] mt-0.5">
                          from {cr.requester} &bull; {cr.focus}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="bg-white border border-[#e2e5e3] rounded-[4px] p-5 shadow-sm">
                  <div className="font-heading font-semibold text-[13.5px] text-[#121814] mb-3">
                    Recent SLA Alerts
                  </div>
                  <div className="space-y-2">
                    {SLA_ALERTS.map((a, idx) => (
                      <div key={idx} className="flex gap-2.5 py-2 border-b border-[#eef0ef] text-[12.5px]">
                        <span
                          className="w-1.5 h-1.5 rounded-full shrink-0 mt-1.5"
                          style={{ backgroundColor: a.color }}
                        />
                        <span className="text-[#4a514c]">{a.text}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ============ LEAD-01.5: SJT CLINICAL APPROVAL GATE ============ */}
        {tab === "sjt" && (
          <div className="p-8 lg:p-10">
            <div className="text-[11px] tracking-[0.16em] text-[#1B7339] font-semibold font-heading uppercase">
              LEAD-01.5 &middot; SITUATIONAL JUDGMENT MODULE (SJT) APPROVAL GATE
            </div>
            <h1 className="font-heading font-bold text-3xl text-[#121814] mt-2 tracking-[-0.01em]">
              Clinical Lead SJT Scenario Review
            </h1>
            <p className="text-[14px] text-[#6a716c] mt-1">
              Section 6 Governance Rule: Review, edit, and approve all 60 draft situational judgment scenarios across Set A (Crisis), Set B (Routine), and Set D (Desk &amp; Custody).
            </p>

            {/* SJT Set Filter Bar */}
            <div className="mt-5 flex items-center gap-2 flex-wrap bg-white p-3 border border-[#e2e5e3] rounded-[4px]">
              <span className="text-[11px] font-heading font-semibold text-[#8a908c] uppercase mr-2">
                Filter Module Set:
              </span>
              {[
                { id: "ALL", label: `ALL SCENARIOS (${ALL_SJT_ITEMS.length})` },
                { id: "FIELD_A", label: "SET A: CRISIS JUDGMENT (20)" },
                { id: "FIELD_B", label: "SET B: ROUTINE CONDUCT (20)" },
                { id: "DESK_D", label: "SET D: CUSTODY & DESK (20)" },
              ].map((sf) => (
                <button
                  key={sf.id}
                  onClick={() => setSjtSetFilter(sf.id)}
                  className={`px-3 py-1.5 rounded-[2px] text-[12px] font-heading font-semibold transition-colors cursor-pointer border ${
                    sjtSetFilter === sf.id
                      ? "bg-[#121814] text-white border-[#121814]"
                      : "bg-white text-[#6a716c] border-[#c9cdca] hover:border-[#121814]"
                  }`}
                >
                  {sf.label}
                </button>
              ))}
            </div>

            <div className="mt-6 space-y-4">
              {ALL_SJT_ITEMS.filter((item) => {
                if (sjtSetFilter === "FIELD_A") return item.id.startsWith("SJT_0") || item.id.startsWith("SJT_1") || item.id.startsWith("SJT_2");
                if (sjtSetFilter === "FIELD_B") return item.id.startsWith("SJT_B_");
                if (sjtSetFilter === "DESK_D") return item.targetTrack === "DESK";
                return true;
              }).map((item) => (
                <div key={item.id} className="p-5 rounded-[4px] border border-[#e2e5e3] bg-white flex flex-col md:flex-row gap-5 items-start">
                  <img
                    src={item.imageAssetPath}
                    alt={item.imageAltText.en}
                    className="w-36 h-28 object-cover rounded-[3px] border border-[#e2e5e3] shrink-0"
                  />
                  <div className="flex-1">
                    <div className="flex items-center justify-between flex-wrap gap-2">
                      <h3 className="font-heading font-bold text-base text-[#121814]">
                        Scenario {item.itemNumber}: {item.title.en}
                      </h3>
                      <span className="text-[11px] font-bold px-2.5 py-1 bg-[#1B733919] text-[#1B7339] border border-[#1B733944] rounded-[2px] font-heading uppercase">
                        {item.clinicalApprovalStatus}
                      </span>
                    </div>
                    <p className="text-[13.5px] text-[#4a504c] mt-1.5 leading-relaxed font-medium">
                      "{item.scenarioText.en}"
                    </p>
                    <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-2 text-[12.5px] text-[#6a716c]">
                      {item.options.map((opt) => (
                        <div key={opt.key} className="p-2 bg-[#f8f9fa] border border-[#e2e5e3] rounded-[3px]">
                          <strong>Option {opt.key}:</strong> {opt.text.en}
                        </div>
                      ))}
                    </div>
                  </div>
                  <div className="shrink-0 flex flex-col gap-2">
                    <button
                      onClick={() => setToast(`Scenario ${item.itemNumber} clinically approved by Clinical Lead.`)}
                      className="px-4 py-2 bg-[#1B7339] hover:bg-[#12562b] text-white text-[12.5px] font-semibold rounded-[2px] transition-colors cursor-pointer"
                    >
                      ✓ Re-Approve
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ============ LEAD-02: CALIBRATION & OVERRIDE ANALYTICS ============ */}
        {tab === "calibration" && (
          <div className="p-8 lg:p-10">
            <div className="text-[11px] tracking-[0.16em] text-[#1B7339] font-semibold font-heading uppercase">
              LEAD-02 &middot; CALIBRATION &amp; OVERRIDE ANALYTICS
            </div>
            <h1 className="font-heading font-bold text-3xl text-[#121814] mt-2 tracking-[-0.01em]">
              Override Calibration
            </h1>

            <div className="mt-4 flex items-center gap-2.5 bg-[#b8791f12] border border-[#b8791f45] px-4 py-3 rounded-[2px]">
              <span className="font-heading font-bold text-[#b8791f]">[!]</span>
              <span className="text-[12.5px] text-[#7a5416] font-semibold">
                Calibration signal for clinical discussion and quality assurance — not a performance score.
              </span>
            </div>

            <div className="flex justify-end gap-2 mt-5">
              {["30D", "QTR", "YTD"].map((rangeKey) => (
                <button
                  key={rangeKey}
                  onClick={() => setDateRange(rangeKey)}
                  className={`px-3.5 py-2 text-[12.5px] font-semibold rounded-[2px] cursor-pointer border ${
                    dateRange === rangeKey
                      ? "bg-[#121814] text-white border-[#121814]"
                      : "bg-white text-[#121814] border-[#c9cdca]"
                  }`}
                >
                  {rangeKey === "30D" ? "Last 30 Days" : rangeKey === "QTR" ? "Last Quarter" : "Year to Date"}
                </button>
              ))}
            </div>

            {/* Trend Chart Card */}
            <div className="bg-white border border-[#e2e5e3] rounded-[4px] p-6 mt-4 shadow-sm">
              <div className="font-heading font-semibold text-[14px] text-[#121814] mb-4">
                Aggregate Override Trend
              </div>
              <div className="flex items-end gap-3 h-32 pt-4">
                {Array.from({ length: 8 }).map((_, i) => {
                  const flaggedH = 30 + ((i * 7) % 50);
                  const overrideH = 10 + ((i * 5) % 30);
                  return (
                    <div key={i} className="flex-1 flex flex-col items-center gap-1.5">
                      <div className="w-full flex flex-col-reverse h-24">
                        <div style={{ height: `${flaggedH}px` }} className="w-full bg-[#e2e5e3]" />
                        <div style={{ height: `${overrideH}px` }} className="w-full bg-[#1B7339]" />
                      </div>
                      <span className="text-[10.5px] text-[#8a908c]">W{i + 1}</span>
                    </div>
                  );
                })}
              </div>
              <div className="flex gap-4 mt-3 text-[11px] text-[#8a908c]">
                <span className="flex items-center gap-1.5">
                  <span className="w-2 h-2 bg-[#e2e5e3]" /> AI-flagged risk
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="w-2 h-2 bg-[#1B7339]" /> Override rate
                </span>
              </div>
            </div>

            {/* Calibration Table */}
            <div className="bg-white border border-[#e2e5e3] rounded-[4px] mt-5 overflow-hidden shadow-sm">
              <div className="grid grid-cols-12 gap-2 px-5 py-3 border-b border-[#e2e5e3] text-[11px] font-semibold tracking-wider text-[#6a716c] uppercase">
                <div className="col-span-3">CLINICIAN</div>
                <div className="col-span-2">REVIEWED</div>
                <div className="col-span-2">OVERRIDES</div>
                <div className="col-span-2">RATE</div>
                <div className="col-span-3 text-right">PRIMARY DOMAINS / LOG</div>
              </div>

              {CALIBRATION_DATA.map((r, idx) => {
                const ratePct = Math.round((r.overrides / r.reviewed) * 100);
                const rateColor = ratePct > 20 ? "#b83a2f" : ratePct > 10 ? "#b8791f" : "#1B7339";
                return (
                  <div
                    key={idx}
                    className="grid grid-cols-12 gap-2 px-5 py-4 border-b border-[#e2e5e3] items-center text-[13px]"
                  >
                    <div className="col-span-3">
                      <div className="font-heading font-semibold text-[#121814]">{r.name}</div>
                      <div className="text-[11.5px] text-[#8a908c]">{r.license}</div>
                    </div>
                    <div className="col-span-2 text-[#4a514c]">{r.reviewed}</div>
                    <div className="col-span-2 text-[#4a514c]">{r.overrides}</div>
                    <div className="col-span-2 font-heading font-bold" style={{ color: rateColor }}>
                      {ratePct}%
                    </div>
                    <div className="col-span-3 flex justify-between items-center">
                      <span className="text-[12.5px] text-[#6a716c] truncate max-w-[120px]">
                        {r.domains}
                      </span>
                      <button
                        onClick={() => {
                          setActiveLogClinician(r.name);
                          setShowOverrideLog(true);
                        }}
                        className="bg-transparent border border-[#c9cdca] hover:border-[#121814] text-[#121814] px-3 py-1.5 rounded-[2px] text-[12px] font-semibold transition-colors cursor-pointer"
                      >
                        View Override Log
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ============ LEAD-03: WORKLOAD & REASSIGNMENT MANAGER ============ */}
        {tab === "reassign" && (
          <div className="p-8 lg:p-10">
            <div className="text-[11px] tracking-[0.16em] text-[#1B7339] font-semibold font-heading uppercase">
              LEAD-03 &middot; WORKLOAD &amp; REASSIGNMENT MANAGER
            </div>
            <h1 className="font-heading font-bold text-3xl text-[#121814] mt-2 tracking-[-0.01em]">
              Reassign Cases
            </h1>

            {/* Clinician Load Grid */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-[1px] bg-[#e2e5e3] border border-[#e2e5e3] rounded-[3px] overflow-hidden mt-6">
              {CLINICIANS.map((cl) => {
                const pct = Math.round((cl.active / cl.max) * 100);
                const barColor = pct > 80 ? "#b83a2f" : pct > 50 ? "#b8791f" : "#1B7339";
                return (
                  <div key={cl.id} className="bg-white p-4.5">
                    <div className="font-heading font-semibold text-[13px] text-[#121814]">
                      {cl.name}
                    </div>
                    <div className="text-[12px] text-[#6a716c] mt-1.5">
                      {cl.active} / {cl.max} active
                    </div>
                    <div className="h-1.5 bg-[#eef0ef] rounded-[2px] mt-2 overflow-hidden">
                      <div style={{ width: `${pct}%`, backgroundColor: barColor }} className="h-full" />
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Backlog Cases Table */}
            <div className="bg-white border border-[#e2e5e3] rounded-[4px] mt-6 overflow-hidden shadow-sm">
              <div className="grid grid-cols-12 gap-2 px-5 py-3 border-b border-[#e2e5e3] text-[11px] font-semibold tracking-wider text-[#6a716c] uppercase">
                <div className="col-span-1">SELECT</div>
                <div className="col-span-3">CASE TICKET</div>
                <div className="col-span-3">TYPE</div>
                <div className="col-span-3">ORIGINAL CLINICIAN</div>
                <div className="col-span-2">STATUS</div>
              </div>

              {BACKLOG_CASES.map((b) => (
                <div
                  key={b.ticket}
                  className="grid grid-cols-12 gap-2 px-5 py-3.5 border-b border-[#eef0ef] items-center text-[13px]"
                >
                  <div className="col-span-1">
                    <input
                      type="checkbox"
                      checked={!!backlogChecked[b.ticket]}
                      onChange={() => handleToggleBacklog(b.ticket)}
                      className="accent-[#1B7339] w-4 h-4 cursor-pointer"
                    />
                  </div>
                  <div className="col-span-3 font-heading font-semibold text-[#121814]">
                    {b.ticket}
                  </div>
                  <div className="col-span-3 text-[#4a514c]">{b.type}</div>
                  <div className="col-span-3 text-[#4a514c]">{b.original}</div>
                  <div className="col-span-2 text-[#8a908c]">{b.status}</div>
                </div>
              ))}
            </div>

            {/* Reassignment Control Box */}
            <div className="bg-white border border-[#e2e5e3] rounded-[4px] mt-5 p-6 shadow-sm">
              <div className="font-heading font-semibold text-[14px] text-[#121814] mb-4">
                Reassignment Control
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
                <div>
                  <label className="block text-[11px] tracking-[0.1em] text-[#6a716c] font-semibold uppercase mb-1.5">
                    TARGET CLINICIAN
                  </label>
                  <select
                    value={targetClinician}
                    onChange={(e) => {
                      setTargetClinician(e.target.value);
                      setReassignError(null);
                    }}
                    className="w-full bg-white border border-[#c9cdca] rounded-[2px] p-3 text-[13.5px] text-[#121814] cursor-pointer focus:outline-none focus:border-[#1B7339]"
                  >
                    <option value="">Select target psychiatrist...</option>
                    {CLINICIANS.map((co) => (
                      <option key={co.id} value={co.id}>
                        {co.name} ({co.active}/{co.max} active)
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] tracking-[0.1em] text-[#6a716c] font-semibold uppercase mb-1.5">
                    REASON
                  </label>
                  <select
                    value={reassignReason}
                    onChange={(e) => setReassignReason(e.target.value)}
                    className="w-full bg-white border border-[#c9cdca] rounded-[2px] p-3 text-[13.5px] text-[#121814] cursor-pointer focus:outline-none focus:border-[#1B7339]"
                  >
                    <option value="LEAVE">Medical Leave</option>
                    <option value="BALANCE">Workload Balancing</option>
                    <option value="ESCALATION">Specialist Escalation</option>
                  </select>
                </div>

                <button
                  onClick={handleReassignSelected}
                  className="bg-[#1B7339] hover:bg-[#12562b] text-white p-3 rounded-[2px] font-semibold text-[13.5px] transition-colors cursor-pointer"
                >
                  Reassign Selected Cases
                </button>
              </div>

              {reassignError && (
                <div className="mt-4 text-[12.5px] text-[#b83a2f] bg-[#b83a2f12] border border-[#b83a2f45] p-3 rounded-[2px] font-medium">
                  {reassignError}
                </div>
              )}
            </div>
          </div>
        )}

        {/* ============ LEAD-04: CONSULTATION QUEUE & WORKSPACE ============ */}
        {tab === "consultqueue" && (
          <div>
            {!activeConsultTicket ? (
              <div className="p-8 lg:p-10">
                <div className="text-[11px] tracking-[0.16em] text-[#1B7339] font-semibold font-heading uppercase">
                  LEAD-04 &middot; CONSULTATION REVIEW QUEUE
                </div>
                <h1 className="font-heading font-bold text-3xl text-[#121814] mt-2 tracking-[-0.01em]">
                  Peer Consultation Queue
                </h1>

                <div className="bg-white border border-[#e2e5e3] rounded-[4px] mt-6 overflow-hidden shadow-sm">
                  <div className="grid grid-cols-12 gap-2 px-5 py-3 border-b border-[#e2e5e3] text-[11px] font-semibold tracking-wider text-[#6a716c] uppercase">
                    <div className="col-span-2">DATE</div>
                    <div className="col-span-3">REQUESTING PSYCHIATRIST</div>
                    <div className="col-span-2">CASE TICKET</div>
                    <div className="col-span-3">FOCUS DOMAIN</div>
                    <div className="col-span-2 text-right">ACTION</div>
                  </div>

                  {CONSULT_QUEUE.map((q) => (
                    <div
                      key={q.ticket}
                      className="grid grid-cols-12 gap-2 px-5 py-4 border-b border-[#e2e5e3] items-center text-[13px]"
                    >
                      <div className="col-span-2 text-[#4a514c]">{q.date}</div>
                      <div className="col-span-3 font-semibold text-[#121814]">{q.requester}</div>
                      <div className="col-span-2 font-heading font-semibold text-[#121814]">
                        {q.ticket}
                      </div>
                      <div className="col-span-3 text-[#4a514c]">{q.focus}</div>
                      <div className="col-span-2 text-right">
                        <button
                          onClick={() => setActiveConsultTicket(q.ticket)}
                          className="bg-[#121814] hover:bg-black text-white px-3.5 py-2 rounded-[2px] text-[12.5px] font-semibold transition-colors cursor-pointer"
                        >
                          Open Workspace &rarr;
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              /* Consultation Workspace */
              <div>
                <div className="bg-white border-b border-[#e2e5e3] px-8 py-5 flex justify-between items-start">
                  <div>
                    <div className="text-[11px] tracking-[0.16em] text-[#1B7339] font-semibold font-heading uppercase">
                      LEAD-04 &middot; CONSULTATION WORKSPACE &mdash; {activeConsultTicket}
                    </div>
                    <h1 className="font-heading font-bold text-2xl text-[#121814] mt-2">
                      Officer Under Review
                    </h1>
                    <div className="text-[13px] text-[#6a716c] mt-1">
                      Requested by {activeConsult?.requester} &bull; Focus: {activeConsult?.focus}
                    </div>
                  </div>
                  <button
                    onClick={() => setActiveConsultTicket(null)}
                    className="bg-transparent border border-[#c9cdca] hover:border-[#121814] text-[#121814] px-4 py-2 rounded-[2px] text-[12.5px] font-semibold transition-colors cursor-pointer"
                  >
                    &larr; Back to Queue
                  </button>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 min-h-[calc(100vh-140px)]">
                  {/* Left: Read-Only Survey Data */}
                  <div className="border-r border-[#e2e5e3] p-7 bg-white">
                    <div className="font-heading font-semibold text-[13.5px] text-[#121814] mb-4">
                      RAW INTAKE DATA (READ-ONLY)
                    </div>
                    <div className="space-y-4">
                      {READONLY_SURVEY.map((d, idx) => (
                        <div key={idx}>
                          <div className="font-heading font-semibold text-[13px] text-[#121814] mb-1.5">
                            {d.name}
                          </div>
                          <div className="space-y-1">
                            {d.items.map((q2, qIdx) => (
                              <div
                                key={qIdx}
                                className="flex justify-between py-2 border-b border-[#eef0ef] text-[12.5px]"
                              >
                                <span className="text-[#4a514c]">{q2.q}</span>
                                <span className="font-semibold text-[#121814]">{q2.a}</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Right: Advice Form */}
                  <div className="p-7 bg-[#fbfbfa] flex flex-col justify-between">
                    <div>
                      <div className="bg-white border border-[#e2e5e3] rounded-[3px] p-4.5">
                        <div className="text-[11px] tracking-[0.08em] text-[#6a716c] font-semibold uppercase">
                          NOTE FROM {activeConsult?.requester}
                        </div>
                        <div className="text-[13px] text-[#4a514c] italic mt-2 leading-relaxed">
                          "{activeConsult?.note}"
                        </div>
                      </div>

                      <div className="mt-5">
                        <label className="block text-[11px] tracking-[0.1em] text-[#6a716c] font-semibold uppercase mb-1.5">
                          CONSULTATION ADVICE
                        </label>
                        <textarea
                          value={consultAdvice}
                          onChange={(e) => setConsultAdvice(e.target.value)}
                          placeholder="Provide clinical advice for the requesting psychiatrist…"
                          className="w-full min-h-[160px] bg-white border border-[#c9cdca] rounded-[2px] p-3 text-[13px] focus:outline-none focus:border-[#1B7339]"
                        />
                      </div>
                    </div>

                    <div className="pt-4 flex justify-end border-t border-[#e2e5e3] mt-6">
                      <button
                        onClick={handleSubmitAdvice}
                        className="bg-[#1B7339] hover:bg-[#12562b] text-white px-6 py-3 rounded-[2px] font-semibold text-[13.5px] transition-colors cursor-pointer"
                      >
                        Submit Consultation Advice
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </main>

      {/* OVERRIDE LOG MODAL */}
      {showOverrideLog && activeLogClinician && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#12181480] backdrop-blur-xs">
          <div className="bg-white rounded-[4px] border border-[#e2e5e3] max-w-2xl w-full p-6 text-[#121814] shadow-2xl animate-rise max-h-[82vh] overflow-y-auto">
            <div className="flex justify-between items-center pb-4 border-b border-[#e2e5e3]">
              <h2 className="font-heading font-bold text-lg">
                Override Log &mdash; {activeLogClinician}
              </h2>
              <button
                onClick={() => setShowOverrideLog(false)}
                className="text-[#6a716c] hover:text-[#121814] text-xl cursor-pointer bg-transparent border-none"
              >
                &times;
              </button>
            </div>

            <div className="mt-4 space-y-3">
              {(OVERRIDE_LOGS[activeLogClinician] || []).map((entry, idx) => (
                <div key={idx} className="border border-[#e2e5e3] rounded-[3px] p-4 bg-[#f8f9fa]">
                  <div className="flex justify-between text-[13px]">
                    <span className="font-heading font-semibold text-[#121814]">{entry.ticket}</span>
                    <span className="text-[11.5px] text-[#8a908c]">{entry.date}</span>
                  </div>
                  <div className="text-[12px] text-[#b83a2f] font-semibold mt-1.5">
                    Flagged: {entry.domain} &rarr; Determination: {entry.determination}
                  </div>
                  <div className="text-[12.5px] text-[#4a514c] mt-2 leading-relaxed">
                    {entry.rationale}
                  </div>
                </div>
              ))}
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
