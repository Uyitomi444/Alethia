"use client";

import Link from "next/link";
import Image from "next/image";
import React, { useState, useEffect } from "react";
import {
  BASELINE_SLOTS,
  FOCUS_MODULE_DEFINITIONS,
  calculateValidityOverlay,
  suggestModulesForReferral,
} from "@/lib/clinical/questionModules";
import { SJT_ITEMS, SJT_SET_B_ITEMS, ALL_SJT_ITEMS } from "@/lib/clinical/sjtData";

type PriorityTier = "URGENT" | "ELEVATED" | "ROUTINE";
type AssessmentType = "INITIAL" | "RENEWAL" | "APPEAL";
type DeterminationType = "FIT" | "MONITOR" | "RESTRICTED" | "UNFIT";
type ReferralType = "ROUTINE_RENEWAL" | "FOR_CAUSE" | "POST_INCIDENT" | "RETURN_TO_DUTY";

interface CaseItem {
  id: string;
  ticket: string;
  name: string;
  rank: string;
  unit: string;
  agency: string;
  firearmHistory: string;
  type: AssessmentType;
  tier: PriorityTier;
  completedAt: string;
  slaMins: number;
  referralType: ReferralType;
  assignmentTrack: "FIELD" | "DESK" | "DUAL";
  isTrackOverridden?: boolean;
  overrideReason?: string;
  previousAssignmentTrack?: "FIELD" | "DESK" | "DUAL";
  dualTrackSubstitutionOccurred?: boolean;
  documentedConcern?: string;
  suggestedFocusModules: string[];
  focusModules: string[];
  moduleApproved: boolean;
  moduleApprovedBy?: string;
  moduleApprovedAt?: string;
  questionnaireLanguage: string;
  interviewLanguage: string;
  languageHandlerName?: string;
  languageHandlerRole?: string;
  languageHandlerQualification?: string;
}

const CASES: CaseItem[] = [
  {
    id: "c1",
    ticket: "PSY-2026-0417",
    name: "Insp. C. Adeyemi",
    rank: "Inspector",
    unit: "NPF · Mobile Force Sqn 3",
    agency: "Nigeria Police Force",
    firearmHistory: "Active — 6yrs, no incidents",
    type: "RENEWAL",
    tier: "URGENT",
    completedAt: "22 Jul, 08:14",
    slaMins: 38,
    referralType: "POST_INCIDENT",
    assignmentTrack: "FIELD",
    previousAssignmentTrack: "DESK",
    documentedConcern: "Officer discharged sidearm during argument at checkpoint after 14-hour shift deployment.",
    suggestedFocusModules: ["MOD_IMPULSE", "MOD_ANGER"],
    focusModules: ["MOD_IMPULSE", "MOD_ANGER", "MOD_SLEEP"],
    moduleApproved: true,
    moduleApprovedBy: "Dr. O. Adeleke (MDCN #48291)",
    moduleApprovedAt: "22 Jul, 08:00",
    questionnaireLanguage: "en",
    interviewLanguage: "en",
  },
  {
    id: "c2",
    ticket: "PSY-2026-0412",
    name: "Sgt. F. Okonkwo",
    rank: "Sergeant",
    unit: "NSCDC · Critical Infra Unit",
    agency: "NSCDC",
    firearmHistory: "Active — 3yrs",
    type: "INITIAL",
    tier: "ELEVATED",
    completedAt: "22 Jul, 07:02",
    slaMins: 210,
    referralType: "FOR_CAUSE",
    assignmentTrack: "DESK",
    documentedConcern: "Supervisor report of increased irritability, unexcused tardiness, and verbal altercation with junior officer.",
    suggestedFocusModules: ["MOD_ANGER", "MOD_EMOTIONAL"],
    focusModules: ["MOD_ANGER", "MOD_EMOTIONAL"],
    moduleApproved: false,
    questionnaireLanguage: "en",
    interviewLanguage: "ha",
    languageHandlerName: "Dr. O. Adeleke",
    languageHandlerRole: "BILINGUAL_STAFF_PSYCHIATRIST",
    languageHandlerQualification: "MDCN #48291 · Native Hausa Assessor",
  },
  {
    id: "c3",
    ticket: "PSY-2026-0405",
    name: "Cst. M. Ibrahim",
    rank: "Constable",
    unit: "NPF · Area Command 2",
    agency: "Nigeria Police Force",
    firearmHistory: "None on file",
    type: "APPEAL",
    tier: "ROUTINE",
    completedAt: "21 Jul, 16:40",
    slaMins: 1380,
    referralType: "ROUTINE_RENEWAL",
    assignmentTrack: "DUAL",
    dualTrackSubstitutionOccurred: true,
    suggestedFocusModules: [],
    focusModules: [],
    moduleApproved: true,
    moduleApprovedBy: "Dr. A. Bello (MDCN #39182)",
    moduleApprovedAt: "21 Jul, 15:30",
    questionnaireLanguage: "en",
    interviewLanguage: "en",
  },
  {
    id: "c4",
    ticket: "PSY-2026-0399",
    name: "Officer T. Danladi",
    rank: "Officer II",
    unit: "ALPSPN · Corporate Detail",
    agency: "Private Security (ALPSPN)",
    firearmHistory: "Active — 1yr",
    type: "RENEWAL",
    tier: "ROUTINE",
    completedAt: "21 Jul, 14:15",
    slaMins: 1520,
    referralType: "RETURN_TO_DUTY",
    assignmentTrack: "FIELD",
    documentedConcern: "Return-to-duty assessment following 3-month medical leave post-incident recovery.",
    suggestedFocusModules: ["MOD_EMOTIONAL", "MOD_INSIGHT"],
    focusModules: ["MOD_EMOTIONAL", "MOD_INSIGHT"],
    moduleApproved: true,
    moduleApprovedBy: "Dr. O. Adeleke (MDCN #48291)",
    moduleApprovedAt: "21 Jul, 13:00",
    questionnaireLanguage: "en",
    interviewLanguage: "en",
  },
  {
    id: "c5",
    ticket: "PSY-2026-0388",
    name: "DSP K. Eze",
    rank: "Deputy Superintendent",
    unit: "DSS · Field Ops",
    agency: "DSS",
    firearmHistory: "Active — 11yrs",
    type: "INITIAL",
    tier: "ELEVATED",
    completedAt: "21 Jul, 09:55",
    slaMins: 340,
    referralType: "ROUTINE_RENEWAL",
    assignmentTrack: "FIELD",
    suggestedFocusModules: [],
    focusModules: [],
    moduleApproved: true,
    moduleApprovedBy: "Dr. A. Bello (MDCN #39182)",
    moduleApprovedAt: "21 Jul, 09:00",
    questionnaireLanguage: "en",
    interviewLanguage: "yo", // Unverified non-English interview to trigger ERR_UNVERIFIED_INTERVIEW_LANGUAGE gate!
  },
];

const TIER_STYLES = {
  URGENT: { bg: "#b83a2f14", color: "#b83a2f" },
  ELEVATED: { bg: "#b8791f14", color: "#b8791f" },
  ROUTINE: { bg: "#1B733914", color: "#1B7339" },
};

interface RubricDomain {
  name: string;
  severity: "HIGH" | "MODERATE" | "LOW";
  quote: string;
  criteria: string;
}

const RUBRIC_DOMAINS: RubricDomain[] = [
  {
    name: "Emotional Stability",
    severity: "MODERATE",
    quote: "I get overwhelmed sometimes but I manage it on my own.",
    criteria: "Maps to DSM-adjacent affect regulation criteria.",
  },
  {
    name: "Impulse Control",
    severity: "LOW",
    quote: "I always think before I act, especially with a weapon.",
    criteria: "Consistent with baseline impulse-control markers.",
  },
  {
    name: "Judgment",
    severity: "LOW",
    quote: "I would call my supervisor before making that call.",
    criteria: "No deviation from procedural judgment norms.",
  },
  {
    name: "Anger / Aggression",
    severity: "HIGH",
    quote: "There was one incident where I nearly discharged my weapon out of anger.",
    criteria: "Hard risk trigger — explicit firearm misuse admission.",
  },
  {
    name: "Substance Use",
    severity: "LOW",
    quote: "I don’t drink during active duty periods.",
    criteria: "No indication of dependence.",
  },
  {
    name: "Sleep / Wellbeing",
    severity: "MODERATE",
    quote: "Maybe 4 hours a night since the redeployment.",
    criteria: "Chronic sleep deficit flagged for monitoring.",
  },
  {
    name: "Insight",
    severity: "LOW",
    quote: "I know when I need to step back from a post.",
    criteria: "Strong self-awareness indicators.",
  },
  {
    name: "Social Support",
    severity: "LOW",
    quote: "My family and unit both check in on me regularly.",
    criteria: "Adequate support network reported.",
  },
];

const SEVERITY_STYLES = {
  HIGH: { bg: "#b83a2f14", color: "#b83a2f", border: "#b83a2f55" },
  MODERATE: { bg: "#b8791f14", color: "#b8791f", border: "#e2e5e3" },
  LOW: { bg: "#1B733912", color: "#1B7339", border: "#e2e5e3" },
};

const SURVEY_DOMAINS = [
  {
    name: "Emotional Regulation",
    items: [
      { q: "I feel in control of my reactions under stress.", a: "Agree" },
      { q: "I have felt overwhelmed in the past 30 days.", a: "Sometimes" },
    ],
  },
  {
    name: "Impulse Control",
    items: [
      { q: "I act before thinking in high-pressure moments.", a: "Rarely" },
      { q: "I have made a decision I later regretted while armed.", a: "Once" },
    ],
  },
  {
    name: "Substance Use",
    items: [
      { q: "I use alcohol to cope with work stress.", a: "Never" },
      { q: "Frequency of alcohol use, past 30 days.", a: "0 times" },
    ],
  },
];

const COLLATERAL_RECORDS = [
  {
    title: "Annual Performance Appraisal FY2025",
    date: "14 Jan 2026",
    source: "NPF Mobile Force Sqn 3",
    summary: 'Rated "Satisfactory". One noted commendation for de-escalation during civil disturbance response.',
  },
  {
    title: "Internal Affairs Record Check",
    date: "02 Mar 2026",
    source: "NPF IA Division",
    summary: "No open complaints. One closed complaint (2023) — unsubstantiated.",
  },
];

const TRANSCRIPT_LINES = [
  { time: "00:12", text: "Interviewer: Can you describe a recent high-stress incident on duty?" },
  { time: "00:19", text: "Subject: There was a checkpoint stop that escalated quickly last month." },
  { time: "00:41", text: "Subject: I felt my heart racing but I kept my hands off the weapon." },
  { time: "01:03", text: "Interviewer: Has that kind of anger come up before?" },
  { time: "01:10", text: "Subject: There was one incident where I nearly discharged my weapon out of anger." },
  { time: "01:32", text: "Subject: It was during a personal dispute, not on duty. I sought counsel after." },
];

const CONSULTANTS = [
  { id: "k1", name: "Dr. N. Adekunle — Clinical Lead" },
  { id: "k2", name: "Dr. S. Yakubu — Senior Psychiatrist" },
  { id: "k3", name: "Dr. R. Chukwu — Senior Psychiatrist" },
];

const FOCUS_AREAS = [
  "Trauma Severity",
  "Substance Misuse Threshold",
  "Firearm Restriction Scope",
  "General Second Opinion",
];

const DETERMINATION_OPTIONS = [
  { id: "FIT", label: "FIT", desc: "Unrestricted full duty." },
  { id: "MONITOR", label: "FIT WITH MONITORING", desc: "Cleared for duty with scheduled clinical follow-up." },
  { id: "RESTRICTED", label: "RESTRICTED", desc: "Modified duty; restricted from active firearm authorization." },
  { id: "UNFIT", label: "UNFIT", desc: "Temporarily or permanently relieved from active duty." },
];

function formatSla(mins: number) {
  if (mins < 60) return `${mins}m left`;
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return `${h}h ${m}m left`;
}

function getSlaColor(mins: number) {
  if (mins < 60) return "#b83a2f";
  if (mins < 300) return "#b8791f";
  return "#4a514c";
}

export default function PsychiatristPortalPage() {
  const [view, setView] = useState<"queue" | "review">("queue");
  const [activeCaseId, setActiveCaseId] = useState<string>("c1");
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  // Queue Filters
  const [search, setSearch] = useState("");
  const [tierFilter, setTierFilter] = useState<string>("ALL");
  const [typeFilter, setTypeFilter] = useState<string>("ALL");

  // Workspace Tabs
  const [leftTab, setLeftTab] = useState<"baseline" | "sjt" | "approval" | "survey" | "audio" | "collateral">("baseline");
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState("1x");

  // Drawers & Modals
  const [showDetermination, setShowDetermination] = useState(false);
  const [determination, setDetermination] = useState<DeterminationType | null>(null);
  const [limitations, setLimitations] = useState("");
  const [justification, setJustification] = useState("");

  const [showOverride, setShowOverride] = useState(false);
  const [overrideText, setOverrideText] = useState("");
  const [check1, setCheck1] = useState(false);
  const [check2, setCheck2] = useState(false);

  const [showConsult, setShowConsult] = useState(false);
  const [consultant, setConsultant] = useState(CONSULTANTS[0].id);
  const [focusChecked, setFocusChecked] = useState<Record<string, boolean>>({});
  const [consultNote, setConsultNote] = useState("");

  // Track Override State
  const [showTrackOverrideModal, setShowTrackOverrideModal] = useState(false);
  const [overrideTrackChoice, setOverrideTrackChoice] = useState<"FIELD" | "DESK" | "DUAL">("FIELD");
  const [trackOverrideJustification, setTrackOverrideJustification] = useState("");

  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3200);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const activeCase = CASES.find((c) => c.id === activeCaseId) || CASES[0];

  const filteredCases = CASES.filter((c) => {
    const matchTier = tierFilter === "ALL" || c.tier === tierFilter;
    const matchType = typeFilter === "ALL" || c.type === typeFilter;
    const matchSearch =
      !search || c.ticket.toLowerCase().includes(search.toLowerCase()) || c.name.toLowerCase().includes(search.toLowerCase());
    return matchTier && matchType && matchSearch;
  });

  const handleOpenCase = (id: string) => {
    setActiveCaseId(id);
    setView("review");
    setLeftTab("survey");
    setDetermination(null);
    setJustification("");
    setLimitations("");
  };

  const handleFinalizeDetermination = () => {
    if (!determination) return;

    // SECTION 5 HARD GATE: Interview Language Compliance Validation
    const isNonEnglish = activeCase.interviewLanguage && activeCase.interviewLanguage !== "en";
    const hasLanguageHandler =
      activeCase.languageHandlerName &&
      activeCase.languageHandlerName.trim().length > 0 &&
      activeCase.languageHandlerQualification &&
      activeCase.languageHandlerQualification.trim().length > 0;

    if (isNonEnglish && !hasLanguageHandler) {
      alert(
        `[ERR_UNVERIFIED_INTERVIEW_LANGUAGE] BLOCKING CLINICAL ERROR:\n\nThis interview was conducted in non-English ('${activeCase.interviewLanguage}') but lacks a recorded qualified clinical interpreter or bilingual staff psychiatrist.\n\nFinal determination submission is BLOCKED.`
      );
      setToast(`ERR_UNVERIFIED_INTERVIEW_LANGUAGE: Non-English interview ('${activeCase.interviewLanguage}') requires a recorded qualified interpreter.`);
      return;
    }

    const hasHardFlag = RUBRIC_DOMAINS.some((d) => d.severity === "HIGH");
    const isLessRestrictive = hasHardFlag && (determination === "FIT" || determination === "MONITOR");

    if (isLessRestrictive) {
      setShowDetermination(false);
      setShowOverride(true);
      setOverrideText("");
      setCheck1(false);
      setCheck2(false);
    } else {
      setShowDetermination(false);
      setView("queue");
      setToast("Determination finalized and certificate record generated.");
    }
  };

  const handleConfirmOverride = () => {
    if (overrideText.length < 100 || !check1 || !check2) return;
    setShowOverride(false);
    setView("queue");
    setToast("Override logged. Determination finalized.");
  };

  const handleSendConsult = () => {
    setShowConsult(false);
    setConsultNote("");
    setToast("Peer consultation request sent.");
  };

  const isOverrideValid = overrideText.length >= 100 && check1 && check2;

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
          CLINICAL PORTAL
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
                CLINICAL PORTAL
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
          <button
            onClick={() => {
              setView("queue");
              setIsSidebarOpen(false);
            }}
            className={`w-full text-left p-3 rounded-[2px] font-heading font-semibold text-[13px] border-l-2 transition-all cursor-pointer ${
              view === "queue"
                ? "bg-[#1B733922] border-[#1B7339] text-[#F8F9FA]"
                : "bg-transparent border-transparent text-[#a7ada9] hover:text-white hover:bg-white/5"
            }`}
          >
            <div className={`text-[10.5px] tracking-[0.08em] ${view === "queue" ? "text-[#5fd18a]" : "text-[#5c635e]"}`}>
              PSY-01
            </div>
            <div className="mt-0.5">Review Queue</div>
          </button>

          <button
            onClick={() => {
              if (activeCaseId) {
                setView("review");
                setIsSidebarOpen(false);
              }
            }}
            disabled={!activeCaseId}
            className={`w-full text-left p-3 rounded-[2px] font-heading font-semibold text-[13px] border-l-2 transition-all cursor-pointer ${
              view === "review"
                ? "bg-[#1B733922] border-[#1B7339] text-[#F8F9FA]"
                : "bg-transparent border-transparent text-[#a7ada9] hover:text-white hover:bg-white/5"
            } ${!activeCaseId ? "opacity-40 cursor-not-allowed" : ""}`}
          >
            <div className={`text-[10.5px] tracking-[0.08em] ${view === "review" ? "text-[#5fd18a]" : "text-[#5c635e]"}`}>
              PSY-02
            </div>
            <div className="mt-0.5">Case Workspace</div>
          </button>
        </div>

        <div className="mt-auto pt-4 border-t border-[#ffffff14] text-[11px] text-[#5c635e] leading-relaxed">
          Dr. A. Balogun, MDCN<br />
          role: <span className="text-[#8a908c]">PSYCHIATRIST</span><br />
          MFA verified
        </div>
      </aside>

      {/* MAIN CONTENT */}
      <main className="flex-1 min-w-0 relative">
        {/* ============ PSY-01: TRIAGE CASE QUEUE ============ */}
        {view === "queue" && (
          <div className="p-8 lg:p-10">
            <div className="text-[11px] tracking-[0.16em] text-[#1B7339] font-semibold font-heading uppercase">
              PSY-01 &middot; TRIAGE CASE QUEUE
            </div>
            <h1 className="font-heading font-bold text-3xl text-[#121814] mt-2 tracking-[-0.01em]">
              Assigned Review Queue
            </h1>

            {/* Metrics Band */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-[1px] bg-[#e2e5e3] border border-[#e2e5e3] rounded-[3px] overflow-hidden mt-6">
              <div className="bg-white p-4.5">
                <div className="font-heading font-bold text-3xl text-[#121814]">
                  {CASES.length}
                </div>
                <div className="text-[12px] text-[#6a716c] mt-1">Assigned Cases</div>
              </div>
              <div className="bg-white p-4.5">
                <div className="font-heading font-bold text-3xl text-[#b83a2f]">
                  {CASES.filter((c) => c.tier === "URGENT").length}
                </div>
                <div className="text-[12px] text-[#6a716c] mt-1">Urgent Priority</div>
              </div>
              <div className="bg-white p-4.5">
                <div className="font-heading font-bold text-3xl text-[#b8791f]">
                  {CASES.filter((c) => c.slaMins < 120).length}
                </div>
                <div className="text-[12px] text-[#6a716c] mt-1">Approaching SLA Breach</div>
              </div>
              <div className="bg-white p-4.5">
                <div className="font-heading font-bold text-3xl text-[#1B7339]">
                  3
                </div>
                <div className="text-[12px] text-[#6a716c] mt-1">Completed Today</div>
              </div>
            </div>

            {/* Filters */}
            <div className="flex gap-2.5 mt-6 flex-wrap">
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by Case Ticket ID or Name…"
                className="flex-1 min-w-[220px] bg-white border border-[#c9cdca] rounded-[2px] px-3.5 py-2.5 text-[13.5px] focus:outline-none focus:border-[#1B7339] text-[#121814]"
              />
              <select
                value={tierFilter}
                onChange={(e) => setTierFilter(e.target.value)}
                className="bg-white border border-[#c9cdca] rounded-[2px] px-3.5 py-2.5 text-[13.5px] text-[#121814] cursor-pointer focus:outline-none focus:border-[#1B7339]"
              >
                <option value="ALL">All Priority Tiers</option>
                <option value="URGENT">Urgent</option>
                <option value="ELEVATED">Elevated</option>
                <option value="ROUTINE">Routine</option>
              </select>
              <select
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value)}
                className="bg-white border border-[#c9cdca] rounded-[2px] px-3.5 py-2.5 text-[13.5px] text-[#121814] cursor-pointer focus:outline-none focus:border-[#1B7339]"
              >
                <option value="ALL">All Assessment Types</option>
                <option value="INITIAL">Initial</option>
                <option value="RENEWAL">Renewal</option>
                <option value="APPEAL">Appeal</option>
              </select>
            </div>

            {/* Cases Table */}
            <div className="bg-white border border-[#e2e5e3] rounded-[4px] mt-5 overflow-hidden shadow-sm">
              <div className="grid grid-cols-12 gap-2 px-5 py-3 border-b border-[#e2e5e3] text-[11px] font-semibold tracking-wider text-[#6a716c] uppercase">
                <div className="col-span-2">PRIORITY</div>
                <div className="col-span-3">CASE TICKET / CANDIDATE</div>
                <div className="col-span-3">ASSESSMENT / AGENCY</div>
                <div className="col-span-2">INTAKE COMPLETED</div>
                <div className="col-span-2 text-right">SLA / ACTION</div>
              </div>

              {filteredCases.map((c) => {
                const tierStyle = TIER_STYLES[c.tier];
                return (
                  <div
                    key={c.id}
                    className="grid grid-cols-12 gap-2 px-5 py-4 border-b border-[#e2e5e3] items-center hover:bg-[#f8f9fa] transition-colors"
                  >
                    <div className="col-span-2">
                      <span
                        className="text-[10.5px] font-bold tracking-wider px-2 py-1 rounded-[2px] uppercase font-heading"
                        style={{ backgroundColor: tierStyle.bg, color: tierStyle.color }}
                      >
                        {c.tier}
                      </span>
                    </div>
                    <div className="col-span-3">
                      <div className="font-heading font-semibold text-[14px] text-[#121814]">
                        {c.ticket}
                      </div>
                      <div className="text-[12.5px] text-[#6a716c]">{c.name}</div>
                    </div>
                    <div className="col-span-3 text-[13px] text-[#4a514c]">
                      <div>{c.type}</div>
                      <div className="text-[12px] text-[#8a908c]">{c.agency}</div>
                    </div>
                    <div className="col-span-2 text-[13px] text-[#4a514c]">
                      {c.completedAt}
                    </div>
                    <div className="col-span-2 text-right flex items-center justify-end gap-3">
                      <span
                        className="font-heading font-semibold text-[13px]"
                        style={{ color: getSlaColor(c.slaMins) }}
                      >
                        {formatSla(c.slaMins)}
                      </span>
                      <button
                        onClick={() => handleOpenCase(c.id)}
                        className="bg-[#121814] hover:bg-black text-white px-3.5 py-2 rounded-[2px] text-[12.5px] font-semibold transition-colors cursor-pointer"
                      >
                        Open &rarr;
                      </button>
                    </div>
                  </div>
                );
              })}

              {filteredCases.length === 0 && (
                <div className="p-10 text-center text-[13px] text-[#8a908c]">
                  No cases match the current filters.
                </div>
              )}
            </div>
          </div>
        )}

        {/* ============ PSY-02: CLINICAL REVIEW WORKSPACE ============ */}
        {view === "review" && (
          <div>
            {/* Header Banner */}
            <div className="bg-white border-b border-[#e2e5e3] px-8 py-5">
              <div className="flex justify-between items-start flex-wrap gap-4">
                <div>
                  <div className="text-[11px] tracking-[0.16em] text-[#1B7339] font-semibold font-heading uppercase">
                    PSY-02 &middot; CLINICAL REVIEW WORKSPACE &mdash; {activeCase.ticket}
                  </div>
                  <div className="flex items-baseline gap-3 mt-2">
                    <h1 className="font-heading font-bold text-22px tracking-tight text-[#121814]">
                      {activeCase.name}
                    </h1>
                    <span
                      className="text-[10.5px] font-bold tracking-wider px-2 py-1 rounded-[2px] uppercase font-heading"
                      style={{
                        backgroundColor: TIER_STYLES[activeCase.tier].bg,
                        color: TIER_STYLES[activeCase.tier].color,
                      }}
                    >
                      {activeCase.tier}
                    </span>
                  </div>
                  <div className="text-[13px] text-[#6a716c] mt-1">
                    {activeCase.rank} &bull; {activeCase.unit} &bull; Firearm Auth: {activeCase.firearmHistory}
                  </div>
                </div>

                <button
                  onClick={() => setView("queue")}
                  className="bg-transparent border border-[#c9cdca] hover:border-[#121814] text-[#121814] px-4 py-2 rounded-[2px] text-[12.5px] font-semibold transition-colors cursor-pointer"
                >
                  &larr; Back to Queue
                </button>
              </div>

              {/* AI Support Alert */}
              <div className="mt-3.5 flex items-center gap-2.5 bg-[#b8791f12] border border-[#b8791f45] px-3.5 py-2.5 rounded-[2px]">
                <span className="font-heading font-bold text-[#b8791f]">[!]</span>
                <span className="text-[12.5px] text-[#7a5416] font-semibold">
                  AI DECISION SUPPORT &mdash; CLINICAL JUDGMENT REQUIRED. THIS SUMMARY DOES NOT CONSTITUTE A DETERMINATION.
                </span>
              </div>

              {/* Section 7: Linguistic Context & Interview Language Compliance Card */}
              <div className="mt-3 bg-[#f8f9fa] border border-[#e2e5e3] rounded-[3px] p-3.5 flex items-center justify-between flex-wrap gap-3">
                <div className="flex items-center gap-4 text-[12.5px]">
                  <div>
                    <span className="text-[#8a908c] font-heading font-semibold text-[11px] uppercase block">Questionnaire Language:</span>
                    <strong className="text-[#121814]">{activeCase.questionnaireLanguage === "en" ? "English (Official)" : activeCase.questionnaireLanguage}</strong>
                  </div>
                  <div className="h-6 w-px bg-[#e2e5e3]" />
                  <div>
                    <span className="text-[#8a908c] font-heading font-semibold text-[11px] uppercase block">Interview Language:</span>
                    <strong className="text-[#121814]">{activeCase.interviewLanguage === "en" ? "English" : activeCase.interviewLanguage.toUpperCase()}</strong>
                  </div>
                  <div className="h-6 w-px bg-[#e2e5e3]" />
                  <div>
                    <span className="text-[#8a908c] font-heading font-semibold text-[11px] uppercase block">Clinical Interpreter / Handler:</span>
                    {activeCase.languageHandlerName ? (
                      <span className="text-[#1B7339] font-medium">
                        {activeCase.languageHandlerName} ({activeCase.languageHandlerQualification})
                      </span>
                    ) : (
                      <span className={activeCase.interviewLanguage !== "en" ? "text-[#b83a2f] font-bold" : "text-[#6a716c]"}>
                        {activeCase.interviewLanguage !== "en" ? "⚠️ UNRECORDED (SUBMISSION BLOCKED)" : "N/A (English Interview)"}
                      </span>
                    )}
                  </div>
                </div>

                <span className={`text-[10.5px] font-bold px-2 py-0.5 rounded-[2px] uppercase font-heading ${
                  activeCase.interviewLanguage === "en" || activeCase.languageHandlerName
                    ? "bg-[#1B733919] text-[#1B7339] border border-[#1B733944]"
                    : "bg-[#b83a2f19] text-[#b83a2f] border border-[#b83a2f44]"
                }`}>
                  {activeCase.interviewLanguage === "en" || activeCase.languageHandlerName ? "Language Verified" : "Language Unverified"}
                </span>
              </div>

              {/* Assignment Track Differentiation & Clinician Override Card */}
              <div className="mt-3 bg-[#f8f9fa] border border-[#e2e5e3] rounded-[3px] p-3.5 flex items-center justify-between flex-wrap gap-3">
                <div className="flex items-center gap-4 text-[12.5px] flex-wrap">
                  <div>
                    <span className="text-[#8a908c] font-heading font-semibold text-[11px] uppercase block">ASSIGNMENT TRACK:</span>
                    <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 text-[11.5px] font-bold rounded-[2px] uppercase mt-0.5 ${
                      activeCase.assignmentTrack === "FIELD" ? "bg-[#1B733918] text-[#1B7339] border border-[#1B733944]" :
                      activeCase.assignmentTrack === "DESK" ? "bg-[#2563eb18] text-[#2563eb] border border-[#2563eb44]" :
                      "bg-[#d9770618] text-[#d97706] border border-[#d9770644]"
                    }`}>
                      {activeCase.assignmentTrack === "FIELD" ? "🛡️ FIELD DUTY TRACK" : activeCase.assignmentTrack === "DESK" ? "🏢 DESK & CUSTODY TRACK" : "🔄 DUAL ROTATIONAL TRACK"}
                      {activeCase.isTrackOverridden && <span className="text-[10px] text-[#b83a2f] font-normal">(OVERRIDDEN BY CLINICIAN)</span>}
                    </span>
                  </div>

                  {activeCase.previousAssignmentTrack && (
                    <>
                      <div className="h-6 w-px bg-[#e2e5e3]" />
                      <div className="p-1.5 bg-[#b8791f12] border border-[#b8791f44] rounded-[2px] text-[11.5px] text-[#b8791f]">
                        <strong>⚠️ Recent Posting Shift:</strong> Reassigned from <strong>{activeCase.previousAssignmentTrack}</strong> to <strong>{activeCase.assignmentTrack}</strong> within past cycle.
                      </div>
                    </>
                  )}

                  {activeCase.dualTrackSubstitutionOccurred && (
                    <>
                      <div className="h-6 w-px bg-[#e2e5e3]" />
                      <div className="p-1.5 bg-[#2563eb12] border border-[#2563eb44] rounded-[2px] text-[11.5px] text-[#2563eb]">
                        <strong>🔄 Dual Track Substitution:</strong> Field-variant items substituted for higher-exposure evaluation.
                      </div>
                    </>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setShowTrackOverrideModal(true);
                    setOverrideTrackChoice(activeCase.assignmentTrack);
                    setTrackOverrideJustification(activeCase.overrideReason || "");
                  }}
                  className="bg-transparent border border-[#c9cdca] hover:border-[#121814] text-[#121814] px-3 py-1.5 rounded-[2px] text-[12px] font-semibold transition-colors cursor-pointer"
                >
                  ⚙️ Override Track
                </button>
              </div>
            </div>

            {/* Split Panel */}
            <div className="grid grid-cols-1 lg:grid-cols-2 min-h-[calc(100vh-160px)]">
              {/* Left Panel: Raw Intake Data */}
              <div className="border-r border-[#e2e5e3] p-7 pb-24 bg-white">
                <div className="flex gap-1 border-b border-[#e2e5e3] overflow-x-auto pb-1">
                  {(["baseline", "sjt", "approval", "survey", "audio", "collateral"] as const).map((tKey) => (
                    <button
                      key={tKey}
                      onClick={() => setLeftTab(tKey)}
                      className={`pb-2.5 px-1 mr-4 font-heading text-[13px] font-semibold border-b-2 whitespace-nowrap transition-colors cursor-pointer bg-transparent ${
                        leftTab === tKey
                          ? "border-[#1B7339] text-[#1B7339]"
                          : "border-transparent text-[#6a716c] hover:text-[#121814]"
                      }`}
                    >
                      {tKey === "baseline"
                        ? "20-Slot Baseline Floor"
                        : tKey === "sjt"
                        ? "Situational Judgment (SJT)"
                        : tKey === "approval"
                        ? "Referral & Focus Modules"
                        : tKey === "survey"
                        ? "Self-Report Survey"
                        : tKey === "audio"
                        ? "Audio & Transcript"
                        : "Agency Collateral"}
                    </button>
                  ))}
                </div>

                {/* Tab: Situational Judgment Module (SJT) */}
                {leftTab === "sjt" && (
                  <div className="mt-5 space-y-5">
                    {/* Guardrail Context Banner */}
                    <div className="p-4 bg-[#f8f9fa] border border-[#e2e5e3] rounded-[3px]">
                      <div className="flex items-center gap-2 text-[#b8791f] font-heading font-bold text-[12px] uppercase tracking-wider">
                        <span>ℹ️ Contextual Information Only</span>
                      </div>
                      <p className="text-[12.5px] text-[#5a605c] mt-1.5 leading-relaxed">
                        This section displays operational situational judgment responses for clinical context. This module is <strong>not scored, not weighted, and never included in the AI fitness determination</strong> or severity tiers.
                      </p>
                    </div>

                    {/* Set A vs Set B Section Header */}
                    <div className="flex items-center justify-between border-b border-[#e2e5e3] pb-2">
                      <div className="font-heading font-bold text-[13px] text-[#121814] uppercase tracking-wider">
                        20 Scenarios Set A (Crisis Judgment) &amp; 20 Scenarios Set B (Routine Conduct)
                      </div>
                    </div>

                    {/* SJT Items List */}
                    <div className="space-y-4">
                      {ALL_SJT_ITEMS.map((item, idx) => {
                        const mockSelectedOption = item.options[idx % 4];
                        const mockTimeTakenSeconds = 12 + (idx * 3) % 25;

                        return (
                          <div key={item.id} className="p-4 rounded-[4px] border border-[#e2e5e3] bg-white">
                            <div className="flex items-start gap-4">
                              <img
                                src={item.imageAssetPath}
                                alt={item.imageAltText.en}
                                className="w-24 h-20 object-cover rounded-[3px] border border-[#e2e5e3] shrink-0"
                              />
                              <div className="flex-1">
                                <div className="flex items-center justify-between flex-wrap gap-1">
                                  <span className="font-heading font-bold text-[13.5px] text-[#121814]">
                                    Scenario {item.itemNumber}: {item.title.en}
                                  </span>
                                  <span className="text-[10px] font-bold px-2 py-0.5 bg-[#f0f3f1] text-[#1B7339] border border-[#1B733933] rounded-[2px] font-heading uppercase">
                                    {item.domainLabel}
                                  </span>
                                </div>
                                <p className="text-[12.5px] text-[#6a716c] mt-1 line-clamp-2">
                                  {item.scenarioText.en}
                                </p>
                                <div className="mt-2.5 p-2.5 bg-[#f8f9fa] border border-[#e2e5e3] rounded-[3px] flex items-center justify-between text-[12px]">
                                  <div>
                                    <span className="text-[#8a908c] font-heading font-semibold uppercase text-[10.5px]">Officer Selected: </span>
                                    <strong className="text-[#121814]">
                                      Option {mockSelectedOption.key}: {mockSelectedOption.text.en}
                                    </strong>
                                  </div>
                                  <span className="text-[11px] text-[#8a908c] font-mono shrink-0 ml-3">
                                    ⏱️ {mockTimeTakenSeconds}s
                                  </span>
                                </div>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Tab: Baseline 20 Slots Grouped by 8 Domains */}
                {leftTab === "baseline" && (
                  <div className="mt-5 space-y-5">
                    {/* Validity / Response-Style Overlay */}
                    {(() => {
                      const validity = calculateValidityOverlay({ 1: 5, 2: 2, 3: 4, 4: 5, 5: 5 });
                      return (
                        <div className={`p-4 rounded-[3px] border text-[13px] ${
                          validity.defensivenessFlag || validity.inconsistencyFlag
                            ? "bg-[#b8791f10] border-[#b8791f44] text-[#8a5712]"
                            : "bg-[#1B73390c] border-[#1B733933] text-[#12562b]"
                        }`}>
                          <div className="font-heading font-bold flex items-center justify-between text-[13.5px]">
                            <span>RESPONSE-STYLE / VALIDITY OVERLAY</span>
                            <span className="text-[11px] px-2 py-0.5 rounded-[2px] bg-white border border-current">
                              Informational Only
                            </span>
                          </div>
                          <div className="mt-1 text-[12.5px] leading-relaxed">
                            Defensiveness Indicator: <strong>{validity.defensivenessScore} / 5</strong> &bull;
                            Inconsistency Flag: <strong>{validity.inconsistencyFlag ? "FLAGGED" : "NORMAL"}</strong>
                          </div>
                          {validity.notes.map((note, nIdx) => (
                            <div key={nIdx} className="mt-1 text-[12px] italic text-[#4a514c]">
                              &bull; {note}
                            </div>
                          ))}
                        </div>
                      );
                    })()}

                    <div className="text-[12px] text-[#6a716c] font-medium">
                      Displaying 20 fixed baseline items grouped under 8 clinical assessment domains (CA POST / IACP FFDE Standard):
                    </div>

                    {Array.from(new Set(BASELINE_SLOTS.map((s) => s.domainTag))).map((domainTag) => {
                      const slotsInDomain = BASELINE_SLOTS.filter((s) => s.domainTag === domainTag);
                      const domainName = slotsInDomain[0]?.domainLabel || domainTag;
                      return (
                        <div key={domainTag} className="bg-[#f8f9fa] border border-[#e2e5e3] rounded-[4px] p-4">
                          <div className="font-heading font-bold text-[13px] text-[#1B7339] border-b border-[#e2e5e3] pb-2 uppercase">
                            {domainName} ({slotsInDomain.length} SLOTS)
                          </div>
                          <div className="mt-3 space-y-3">
                            {slotsInDomain.map((slot) => (
                              <div key={slot.slotNumber} className="bg-white border border-[#e2e5e3] rounded-[3px] p-3">
                                <div className="flex justify-between items-center text-[11px] text-[#8a908c] font-heading">
                                  <span>SLOT #{slot.slotNumber} &middot; {slot.itemFormat}</span>
                                  <span className="text-[#1B7339] font-semibold">Response: AGREE (4/5)</span>
                                </div>
                                <div className="text-[13px] font-medium text-[#121814] mt-1.5">
                                  {slot.itemContent}
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* Tab: Referral & Focus Module Governance */}
                {leftTab === "approval" && (
                  <div className="mt-5 space-y-4">
                    {/* Agency Documented Concern Card */}
                    <div className="bg-[#121814] text-white rounded-[4px] p-5 border border-[#ffffff1a]">
                      <div className="flex justify-between items-center">
                        <div className="text-[11px] font-heading font-bold text-[#5fd18a] tracking-widest uppercase">
                          AGENCY REFERRAL DATA &middot; {activeCase.referralType}
                        </div>
                        <span className="text-[11px] px-2 py-0.5 bg-[#ffffff1a] rounded-[2px] text-[#cdd2ce]">
                          Referral Type
                        </span>
                      </div>
                      <div className="font-heading font-semibold text-[15px] text-white mt-3 leading-relaxed">
                        {activeCase.documentedConcern || "Routine periodic evaluation. No specific agency incidents documented."}
                      </div>
                    </div>

                    {/* Clinician Module Approval Gate */}
                    <div className="bg-white border border-[#e2e5e3] rounded-[4px] p-5 shadow-xs">
                      <div className="flex justify-between items-center border-b border-[#e2e5e3] pb-3">
                        <div>
                          <div className="font-heading font-bold text-[15px] text-[#121814]">
                            CLINICIAN MODULE APPROVAL GATE
                          </div>
                          <div className="text-[12px] text-[#6a716c] mt-0.5">
                            Focus modules require explicit psychiatrist confirmation before interview execution.
                          </div>
                        </div>
                        <span className={`text-[11px] font-bold px-2.5 py-1 rounded-[2px] uppercase ${
                          activeCase.moduleApproved
                            ? "bg-[#1B73391f] text-[#1B7339] border border-[#1B733955]"
                            : "bg-[#b8791f1f] text-[#b8791f] border border-[#b8791f55]"
                        }`}>
                          {activeCase.moduleApproved ? "APPROVED & LOCKED" : "APPROVAL PENDING"}
                        </span>
                      </div>

                      <div className="mt-4 space-y-3">
                        <div className="text-[12.5px] font-semibold text-[#121814]">
                          Applied Focus Modules:
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {Object.values(FOCUS_MODULE_DEFINITIONS).map((mod) => {
                            const isSelected = activeCase.focusModules.includes(mod.code);
                            const isSuggested = activeCase.suggestedFocusModules.includes(mod.code);
                            return (
                              <div
                                key={mod.code}
                                className={`p-2.5 rounded-[3px] border text-[12px] flex items-center gap-2 ${
                                  isSelected
                                    ? "bg-[#1B73390d] border-[#1B7339] text-[#121814]"
                                    : "bg-[#f8f9fa] border-[#e2e5e3] text-[#8a908c]"
                                }`}
                              >
                                <span className={`w-2 h-2 rounded-full ${isSelected ? "bg-[#1B7339]" : "bg-[#c9cdca]"}`} />
                                <span className="font-medium">{mod.title}</span>
                                {isSuggested && (
                                  <span className="text-[10px] bg-[#b8791f1f] text-[#b8791f] px-1.5 py-0.5 rounded-[2px] font-semibold">
                                    System Suggested
                                  </span>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      </div>

                      {activeCase.moduleApprovedBy && (
                        <div className="mt-4 p-3 bg-[#f8f9fa] border border-[#e2e5e3] rounded-[3px] text-[12px] text-[#4a514c] flex justify-between">
                          <span>Approved by: <strong>{activeCase.moduleApprovedBy}</strong></span>
                          <span>Timestamp: {activeCase.moduleApprovedAt}</span>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* Tab 1: Survey */}
                {leftTab === "survey" && (
                  <div className="mt-5 space-y-5">
                    {SURVEY_DOMAINS.map((d, idx) => (
                      <div key={idx}>
                        <div className="font-heading font-semibold text-[13.5px] text-[#121814] mb-2">
                          {d.name}
                        </div>
                        <div className="space-y-1">
                          {d.items.map((q, qIdx) => (
                            <div
                              key={qIdx}
                              className="flex justify-between gap-3 py-2 border-b border-[#eef0ef] text-[13px]"
                            >
                              <span className="text-[#4a514c]">{q.q}</span>
                              <span className="font-semibold text-[#121814] shrink-0">
                                {q.a}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* Tab 2: Audio & Transcript */}
                {leftTab === "audio" && (
                  <div className="mt-5 space-y-5">
                    {/* Voice Identity Verification Sample from OFF-02 */}
                    <div className="bg-[#f8f9fa] border border-[#e2e5e3] rounded-[4px] p-4.5">
                      <div className="flex items-center justify-between flex-wrap gap-2 mb-2">
                        <div className="font-heading font-bold text-[13px] text-[#121814] uppercase tracking-wider flex items-center gap-2">
                          <span>🗣️ Voice Identity Verification Sample (OFF-02)</span>
                        </div>
                        <span className="text-[10.5px] font-bold px-2 py-0.5 bg-[#1B733919] text-[#1B7339] border border-[#1B733944] rounded-[2px] font-heading uppercase">
                          Captured at Intake
                        </span>
                      </div>
                      <p className="text-[12.5px] text-[#4a514c] font-medium italic mb-3">
                        "My name is Insp. A. Bello (Inspector), Service No. NPF/AR/118432 with the Nigeria Police Force."
                      </p>

                      <div className="flex items-center gap-3">
                        <button
                          onClick={() => setPlaying(!playing)}
                          className="bg-[#1B7339] hover:bg-[#12562b] text-white rounded-[2px] px-3 py-1.5 font-heading text-[12px] font-semibold flex items-center gap-1.5 cursor-pointer"
                        >
                          <span>{playing ? "❚❚ Pause" : "▶ Play Voice Identity"}</span>
                        </button>
                        <span className="text-[11.5px] text-[#6a716c] font-mono">00:04 / 00:04 &middot; Clear Audio Quality (16kHz PCM)</span>
                      </div>
                    </div>

                    {/* Adaptive Focus Interview Audio Recording (OFF-07) */}
                    <div className="bg-[#f8f9fa] border border-[#e2e5e3] rounded-[4px] p-4.5">
                      <div className="font-heading font-bold text-[13px] text-[#121814] uppercase tracking-wider mb-3">
                        🎙️ Adaptive Focus Interview Recording (OFF-07)
                      </div>
                      <div className="flex items-center gap-3 mb-3">
                        <button
                          onClick={() => setPlaying(!playing)}
                          className="bg-[#121814] hover:bg-black text-white rounded-[2px] w-8 h-8 flex items-center justify-center text-xs cursor-pointer"
                        >
                          {playing ? "❚❚" : "▶"}
                        </button>
                        <div className="flex-1 h-8 flex items-center gap-0.5 overflow-hidden">
                          {Array.from({ length: 40 }).map((_, i) => (
                            <div
                              key={i}
                              className="w-1 bg-[#c9cdca] rounded-[1px] shrink-0"
                              style={{
                                height: `${6 + Math.round(Math.abs(Math.sin(i * 0.7)) * 20)}px`,
                              }}
                            />
                          ))}
                        </div>
                        <span className="text-[11.5px] text-[#6a716c] font-heading shrink-0">
                          {playing ? "00:47 / 02:14" : "00:00 / 02:14"}
                        </span>
                      </div>
                      <div className="flex gap-1.5">
                        {["0.5x", "1x", "1.25x", "1.5x"].map((sp) => (
                          <button
                            key={sp}
                            onClick={() => setSpeed(sp)}
                            className={`px-2.5 py-1 text-[11.5px] border rounded-[2px] cursor-pointer ${
                              speed === sp
                                ? "bg-[#121814] text-white border-[#121814]"
                                : "bg-white text-[#121814] border-[#c9cdca]"
                            }`}
                          >
                            {sp}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-1">
                      {TRANSCRIPT_LINES.map((line, idx) => (
                        <div
                          key={idx}
                          className="p-2.5 rounded-[2px] hover:bg-[#f8f9fa] transition-colors"
                        >
                          <span className="font-heading text-[10.5px] text-[#8a908c] mr-2">
                            {line.time}
                          </span>
                          <span className="text-[13px] text-[#121814]">{line.text}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Tab 3: Agency Collateral */}
                {leftTab === "collateral" && (
                  <div className="mt-5 space-y-3">
                    {COLLATERAL_RECORDS.map((rec, idx) => (
                      <div
                        key={idx}
                        className="border border-[#e2e5e3] rounded-[3px] p-3.5 bg-white"
                      >
                        <div className="font-heading font-semibold text-[13.5px] text-[#121814]">
                          {rec.title}
                        </div>
                        <div className="text-[12px] text-[#8a908c] mt-0.5">
                          {rec.date} &bull; {rec.source}
                        </div>
                        <p className="text-[13px] text-[#4a514c] mt-2 mb-0">
                          {rec.summary}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Right Panel: AI Rubric Synthesis */}
              <div className="p-7 pb-24 bg-[#fbfbfa]">
                <div className="font-heading font-semibold text-[13.5px] text-[#121814] mb-3.5 uppercase tracking-wider">
                  AI 8-DOMAIN RUBRIC SYNTHESIS
                </div>

                <div className="space-y-2.5">
                  {RUBRIC_DOMAINS.map((rd, idx) => {
                    const style = SEVERITY_STYLES[rd.severity];
                    return (
                      <div
                        key={idx}
                        className="bg-white border rounded-[3px] p-3.5 shadow-xs"
                        style={{ borderColor: style.border }}
                      >
                        <div className="flex justify-between items-center">
                          <span className="font-heading font-semibold text-[13.5px] text-[#121814]">
                            {rd.name}
                          </span>
                          <span
                            className="text-[10px] font-bold tracking-wider px-2 py-0.5 rounded-[2px] uppercase font-heading"
                            style={{ backgroundColor: style.bg, color: style.color }}
                          >
                            {rd.severity}
                          </span>
                        </div>
                        <div className="text-[12.5px] text-[#4a514c] italic mt-2">
                          "{rd.quote}"
                        </div>
                        <div className="text-[11.5px] text-[#8a908c] mt-1">
                          {rd.criteria}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Sticky Action Dock */}
            <div className="sticky bottom-0 bg-[#121814] p-4 px-8 flex justify-end gap-3 z-30">
              <button
                onClick={() => setShowConsult(true)}
                className="bg-transparent border border-[#ffffff33] text-[#F8F9FA] hover:bg-white/5 rounded-[2px] px-5 py-3 text-[13.5px] font-semibold cursor-pointer transition-colors"
              >
                Request Peer Consultation
              </button>
              <button
                onClick={() => setShowDetermination(true)}
                className="bg-[#1B7339] hover:bg-[#12562b] text-white rounded-[2px] px-5 py-3 text-[13.5px] font-semibold cursor-pointer transition-colors"
              >
                Submit Fitness Determination
              </button>
            </div>
          </div>
        )}
      </main>

      {/* PSY-03: DETERMINATION DRAWER */}
      {showDetermination && (
        <div className="fixed inset-0 z-40 flex justify-end">
          <div
            onClick={() => setShowDetermination(false)}
            className="absolute inset-0 bg-[#12181466] backdrop-blur-xs"
          />
          <div className="relative w-full max-w-lg bg-white border-l border-[#e2e5e3] p-7 overflow-y-auto z-50 text-[#121814] shadow-2xl flex flex-col justify-between animate-rise">
            <div>
              <div className="text-[11px] tracking-[0.16em] text-[#1B7339] font-semibold font-heading uppercase">
                PSY-03 &middot; CLINICAL DETERMINATION
              </div>
              <h2 className="font-heading font-bold text-xl mt-2 mb-5">
                {activeCase.ticket} &mdash; {activeCase.name}
              </h2>

              <div className="text-[11px] tracking-[0.1em] text-[#6a716c] font-semibold uppercase mb-3">
                SELECT DETERMINATION
              </div>

              <div className="space-y-2.5">
                {DETERMINATION_OPTIONS.map((opt) => {
                  const selected = determination === opt.id;
                  return (
                    <label
                      key={opt.id}
                      className={`flex gap-3 items-start p-3.5 border rounded-[3px] cursor-pointer transition-colors ${
                        selected
                          ? "border-[#1B7339] bg-[#1B733908]"
                          : "border-[#e2e5e3] bg-white hover:border-[#121814]"
                      }`}
                    >
                      <input
                        type="radio"
                        name="det"
                        checked={selected}
                        onChange={() => setDetermination(opt.id as DeterminationType)}
                        className="accent-[#1B7339] mt-1 cursor-pointer"
                      />
                      <div>
                        <div
                          className="font-heading font-bold text-[13.5px]"
                          style={{
                            color:
                              opt.id === "UNFIT"
                                ? "#b83a2f"
                                : opt.id === "RESTRICTED"
                                ? "#b8791f"
                                : "#121814",
                          }}
                        >
                          {opt.label}
                        </div>
                        <div className="text-[12px] text-[#6a716c] mt-0.5">{opt.desc}</div>
                      </div>
                    </label>
                  );
                })}
              </div>

              {(determination === "RESTRICTED" || determination === "UNFIT") && (
                <div className="mt-4">
                  <label className="block text-[11px] tracking-[0.1em] text-[#6a716c] font-semibold uppercase mb-1">
                    FUNCTIONAL LIMITATIONS (REQUIRED)
                  </label>
                  <textarea
                    value={limitations}
                    onChange={(e) => setLimitations(e.target.value)}
                    placeholder="e.g. desk assignment only; no active firearm authorization"
                    className="w-full min-h-[70px] bg-white border border-[#c9cdca] rounded-[2px] p-3 text-[13px] focus:outline-none focus:border-[#1B7339]"
                  />
                </div>
              )}

              <div className="mt-4">
                <label className="block text-[11px] tracking-[0.1em] text-[#6a716c] font-semibold uppercase mb-1">
                  CLINICAL BASIS &amp; JUSTIFICATION
                </label>
                <textarea
                  value={justification}
                  onChange={(e) => setJustification(e.target.value)}
                  placeholder="Clinical rationale, diagnostic observations, and methodology…"
                  className="w-full min-h-[120px] bg-white border border-[#c9cdca] rounded-[2px] p-3 text-[13px] focus:outline-none focus:border-[#1B7339]"
                />
              </div>
            </div>

            <div className="sticky bottom-0 pt-4 bg-white border-t border-[#e2e5e3] flex justify-end gap-2.5 mt-6">
              <button
                onClick={() => {
                  setShowDetermination(false);
                  setToast("Draft saved.");
                }}
                className="bg-transparent border border-[#c9cdca] text-[#121814] px-4 py-2.5 rounded-[2px] text-[13px] font-semibold cursor-pointer"
              >
                Save Draft
              </button>
              <button
                onClick={handleFinalizeDetermination}
                disabled={!determination}
                className={`px-5 py-2.5 rounded-[2px] text-[13px] font-semibold text-white transition-colors ${
                  determination
                    ? "bg-[#1B7339] hover:bg-[#12562b] cursor-pointer"
                    : "bg-[#c9cdca] cursor-not-allowed"
                }`}
              >
                Finalize &amp; Sign Determination
              </button>
            </div>
          </div>
        </div>
      )}

      {/* PSY-04: CLINICAL OVERRIDE MODAL */}
      {showOverride && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#12181480] backdrop-blur-xs">
          <div className="bg-white rounded-[4px] border border-[#e2e5e3] max-w-xl w-full p-6 text-[#121814] shadow-2xl animate-rise">
            <div className="flex items-center gap-3 pb-4 border-b border-[#e2e5e3]">
              <span className="font-heading font-bold text-xl text-[#b83a2f]">[!]</span>
              <h2 className="font-heading font-bold text-lg">
                Clinical Override Justification Required
              </h2>
            </div>

            <div className="mt-4">
              <div className="grid grid-cols-2 gap-[1px] bg-[#e2e5e3] border border-[#e2e5e3] rounded-[3px] overflow-hidden">
                <div className="bg-white p-3.5">
                  <div className="text-[10.5px] tracking-[0.08em] text-[#6a716c] font-semibold uppercase">
                    AI RUBRIC RISK TRIGGER
                  </div>
                  <div className="font-heading font-semibold text-[13.5px] text-[#b83a2f] mt-1">
                    Anger / Aggression &mdash; HIGH RISK (explicit firearm misuse admission)
                  </div>
                </div>
                <div className="bg-white p-3.5">
                  <div className="text-[10.5px] tracking-[0.08em] text-[#6a716c] font-semibold uppercase">
                    SELECTED DETERMINATION
                  </div>
                  <div className="font-heading font-semibold text-[13.5px] text-[#121814] mt-1">
                    {DETERMINATION_OPTIONS.find((d) => d.id === determination)?.label || "—"}
                  </div>
                </div>
              </div>

              <div className="mt-4">
                <label className="block text-[11px] tracking-[0.1em] text-[#6a716c] font-semibold uppercase mb-1">
                  MANDATORY RATIONALE (MIN. 100 CHARACTERS)
                </label>
                <textarea
                  value={overrideText}
                  onChange={(e) => setOverrideText(e.target.value)}
                  placeholder="Explain the clinical basis for overriding this flagged risk…"
                  className="w-full min-h-[100px] bg-white border border-[#c9cdca] rounded-[2px] p-3 text-[13px] focus:outline-none focus:border-[#1B7339]"
                />
                <div
                  className="text-[11.5px] mt-1 font-mono"
                  style={{ color: overrideText.length >= 100 ? "#1B7339" : "#8a908c" }}
                >
                  {overrideText.length} / 100 characters minimum
                </div>
              </div>

              <div className="mt-4 space-y-2.5">
                <label className="flex items-start gap-2.5 text-[12.5px] text-[#4a514c] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={check1}
                    onChange={(e) => setCheck1(e.target.checked)}
                    className="accent-[#1B7339] mt-0.5 cursor-pointer"
                  />
                  <span>
                    I have personally reviewed the raw interview audio and self-report transcript for this domain.
                  </span>
                </label>
                <label className="flex items-start gap-2.5 text-[12.5px] text-[#4a514c] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={check2}
                    onChange={(e) => setCheck2(e.target.checked)}
                    className="accent-[#1B7339] mt-0.5 cursor-pointer"
                  />
                  <span>
                    I confirm that in my professional clinical judgment, the flagged indicator does not impair current duty performance.
                  </span>
                </label>
              </div>
            </div>

            <div className="flex justify-end gap-2.5 mt-6 pt-4 border-t border-[#e2e5e3]">
              <button
                onClick={() => {
                  setShowOverride(false);
                  setShowDetermination(true);
                }}
                className="bg-transparent border border-[#c9cdca] text-[#121814] px-4 py-2.5 rounded-[2px] text-[13px] font-semibold cursor-pointer"
              >
                Cancel &amp; Return to Form
              </button>
              <button
                onClick={handleConfirmOverride}
                disabled={!isOverrideValid}
                className={`px-5 py-2.5 rounded-[2px] text-[13px] font-semibold text-white transition-colors ${
                  isOverrideValid
                    ? "bg-[#1B7339] hover:bg-[#12562b] cursor-pointer"
                    : "bg-[#c9cdca] cursor-not-allowed"
                }`}
              >
                Confirm &amp; Log Override
              </button>
            </div>
          </div>
        </div>
      )}

      {/* PSY-05: PEER CONSULTATION DRAWER */}
      {showConsult && (
        <div className="fixed inset-0 z-40 flex justify-end">
          <div
            onClick={() => setShowConsult(false)}
            className="absolute inset-0 bg-[#12181466] backdrop-blur-xs"
          />
          <div className="relative w-full max-w-md bg-white border-l border-[#e2e5e3] p-7 overflow-y-auto z-50 text-[#121814] shadow-2xl flex flex-col justify-between animate-rise">
            <div>
              <div className="text-[11px] tracking-[0.16em] text-[#1B7339] font-semibold font-heading uppercase">
                PSY-05 &middot; PEER CONSULTATION
              </div>
              <h2 className="font-heading font-bold text-xl mt-2 mb-5">
                Request Peer Consultation
              </h2>

              <div>
                <label className="block text-[11px] tracking-[0.1em] text-[#6a716c] font-semibold uppercase mb-1">
                  CONSULTANT
                </label>
                <select
                  value={consultant}
                  onChange={(e) => setConsultant(e.target.value)}
                  className="w-full bg-white border border-[#c9cdca] rounded-[2px] p-3 text-[13.5px] text-[#121814] cursor-pointer focus:outline-none focus:border-[#1B7339]"
                >
                  {CONSULTANTS.map((co) => (
                    <option key={co.id} value={co.id}>
                      {co.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="mt-5">
                <label className="block text-[11px] tracking-[0.1em] text-[#6a716c] font-semibold uppercase mb-2">
                  FOCUS AREA
                </label>
                <div className="space-y-2">
                  {FOCUS_AREAS.map((fa) => (
                    <label key={fa} className="flex items-center gap-2.5 text-[13px] text-[#4a514c] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={!!focusChecked[fa]}
                        onChange={() => setFocusChecked({ ...focusChecked, [fa]: !focusChecked[fa] })}
                        className="accent-[#1B7339] cursor-pointer"
                      />
                      <span>{fa}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div className="mt-5">
                <label className="block text-[11px] tracking-[0.1em] text-[#6a716c] font-semibold uppercase mb-1">
                  NOTE TO CONSULTANT
                </label>
                <textarea
                  value={consultNote}
                  onChange={(e) => setConsultNote(e.target.value)}
                  placeholder="Specific clinical question…"
                  className="w-full min-h-[100px] bg-white border border-[#c9cdca] rounded-[2px] p-3 text-[13px] focus:outline-none focus:border-[#1B7339]"
                />
              </div>
            </div>

            <div className="sticky bottom-0 pt-4 bg-white border-t border-[#e2e5e3] flex justify-end mt-6">
              <button
                onClick={handleSendConsult}
                className="bg-[#1B7339] hover:bg-[#12562b] text-white px-5 py-3 rounded-[2px] text-[13px] font-semibold cursor-pointer transition-colors"
              >
                Send Consultation Request
              </button>
            </div>
          </div>
        </div>
      )}

      {/* PSYCHIATRIST TRACK OVERRIDE MODAL */}
      {showTrackOverrideModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
          <div className="bg-white border border-[#c9cdca] rounded-[6px] max-w-lg w-full p-7 text-[#121814] shadow-2xl">
            <h3 className="font-heading font-bold text-xl text-[#121814] flex items-center gap-2">
              <span>⚙️</span> Clinician Track Override
            </h3>
            <p className="text-[13px] text-[#6a716c] mt-1.5 leading-relaxed">
              Overriding the officer&apos;s registered assignment track adjusts item variant scoring and certificate limitations. Clinical justification is mandatory and logged to the audit record.
            </p>

            <div className="mt-4 space-y-3">
              <div>
                <label className="text-[11px] font-heading font-semibold text-[#8a908c] uppercase block">Select Override Track:</label>
                <select
                  value={overrideTrackChoice}
                  onChange={(e) => setOverrideTrackChoice(e.target.value as "FIELD" | "DESK" | "DUAL")}
                  className="w-full mt-1 bg-white border border-[#c9cdca] rounded-[3px] p-2.5 text-[13.5px] font-semibold focus:outline-none focus:border-[#1B7339]"
                >
                  <option value="FIELD">🛡️ FIELD TRACK (Checkpoint, Patrol, Tactical)</option>
                  <option value="DESK">🏢 DESK TRACK (Custody, Detention, Records, Admin)</option>
                  <option value="DUAL">🔄 DUAL TRACK (Rotational / Spanning Post)</option>
                </select>
              </div>

              <div>
                <label className="text-[11px] font-heading font-semibold text-[#8a908c] uppercase block">
                  Mandatory Override Justification (Min 25 chars):
                </label>
                <textarea
                  value={trackOverrideJustification}
                  onChange={(e) => setTrackOverrideJustification(e.target.value)}
                  placeholder="Document clinical rationale for overriding track (e.g. Officer reported temporary desk custody assignment pending medical clearance)..."
                  className="w-full mt-1 min-h-[95px] bg-white border border-[#c9cdca] rounded-[3px] p-3 text-[13px] focus:outline-none focus:border-[#1B7339]"
                />
              </div>
            </div>

            <div className="flex gap-3 mt-6">
              <button
                type="button"
                disabled={trackOverrideJustification.trim().length < 25}
                onClick={() => {
                  activeCase.assignmentTrack = overrideTrackChoice;
                  activeCase.isTrackOverridden = true;
                  activeCase.overrideReason = trackOverrideJustification;
                  setShowTrackOverrideModal(false);
                  setToast(`Track overridden to ${overrideTrackChoice}. Audit log updated.`);
                }}
                className={`flex-1 p-3 font-semibold text-[13.5px] rounded-[2px] text-white transition-colors ${
                  trackOverrideJustification.trim().length >= 25 ? "bg-[#1B7339] hover:bg-[#12562b] cursor-pointer" : "bg-[#c9cdca] cursor-not-allowed"
                }`}
              >
                Confirm &amp; Log Track Override
              </button>
              <button
                type="button"
                onClick={() => setShowTrackOverrideModal(false)}
                className="bg-transparent border border-[#c9cdca] text-[#6a716c] p-3 text-[13px] rounded-[2px] cursor-pointer"
              >
                Cancel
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
