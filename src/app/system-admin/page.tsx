"use client";

import Link from "next/link";
import Image from "next/image";
import React, { useState, useEffect } from "react";

type AdminTab = "health" | "users" | "centers" | "audit";

type PlatformRole =
  | "OFFICER"
  | "CENTER_PROCTOR"
  | "PSYCHIATRIST"
  | "CLINICAL_LEAD"
  | "AGENCY_ADMIN"
  | "SYSTEM_ADMIN";

const ROLE_STYLES: Record<PlatformRole, { bg: string; color: string }> = {
  OFFICER: { bg: "#eef0ef", color: "#4a514c" },
  CENTER_PROCTOR: { bg: "#1B733914", color: "#1B7339" },
  PSYCHIATRIST: { bg: "#1B733914", color: "#155e2e" },
  CLINICAL_LEAD: { bg: "#12562b18", color: "#12562b" },
  AGENCY_ADMIN: { bg: "#b8791f14", color: "#b8791f" },
  SYSTEM_ADMIN: { bg: "#121814", color: "#fff" },
};

const ALL_ROLES: PlatformRole[] = [
  "OFFICER",
  "CENTER_PROCTOR",
  "PSYCHIATRIST",
  "CLINICAL_LEAD",
  "AGENCY_ADMIN",
  "SYSTEM_ADMIN",
];

interface UserRecord {
  name: string;
  email: string;
  role: PlatformRole;
  scope: string;
  mfa: "ON" | "OFF";
  status: "Active" | "Suspended";
}

const INITIAL_USERS: UserRecord[] = [
  { name: "Dr. A. Balogun", email: "a.balogun@alethia.ng", role: "PSYCHIATRIST", scope: "Clinical Pool", mfa: "ON", status: "Active" },
  { name: "Dr. N. Adekunle", email: "n.adekunle@alethia.ng", role: "CLINICAL_LEAD", scope: "Clinical Pool", mfa: "ON", status: "Active" },
  { name: "O. Adeyinka", email: "o.adeyinka@lag04.ng", role: "CENTER_PROCTOR", scope: "LAG-04 Ikeja", mfa: "OFF", status: "Active" },
  { name: "Cmdr. B. Suleiman", email: "b.suleiman@npf.gov.ng", role: "AGENCY_ADMIN", scope: "NPF Lagos", mfa: "OFF", status: "Active" },
  { name: "Insp. C. Adeyemi", email: "c.adeyemi@npf.gov.ng", role: "OFFICER", scope: "NPF Lagos", mfa: "OFF", status: "Active" },
  { name: "K. Danjuma", email: "k.danjuma@alethia.ng", role: "SYSTEM_ADMIN", scope: "Platform", mfa: "ON", status: "Suspended" },
];

interface CenterRecord {
  name: string;
  address: string;
  stations: number;
  state: "ONLINE" | "DEGRADED" | "OFFLINE";
  dot: string;
  keyPreview: string;
}

const INITIAL_CENTERS: CenterRecord[] = [
  { name: "Abuja Central Hub", address: "Central Business District, Abuja", stations: 50, state: "ONLINE", dot: "#1B7339", keyPreview: "edge_ABJ01_••••7f3c" },
  { name: "Lagos Ikeja Center", address: "Alausa, Ikeja, Lagos", stations: 38, state: "ONLINE", dot: "#1B7339", keyPreview: "edge_LAG04_••••9a2e" },
  { name: "Kano Regional Center", address: "Nassarawa GRA, Kano", stations: 24, state: "DEGRADED", dot: "#b8791f", keyPreview: "edge_KAN02_••••4b1d" },
  { name: "Port Harcourt Center", address: "GRA Phase 2, Port Harcourt", stations: 20, state: "OFFLINE", dot: "#b83a2f", keyPreview: "edge_PHC01_••••not-issued" },
];

interface AuditEntry {
  seq: string;
  ts: string;
  actor: string;
  actorRole: string;
  action: "READ" | "WRITE" | "EXPORT" | "BREAK_GLASS";
  target: string;
}

const AUDIT_TRAIL: AuditEntry[] = [
  { seq: "#4409218", ts: "22 Jul 09:14:02", actor: "Dr. A. Balogun", actorRole: "PSYCHIATRIST", action: "READ", target: "intake_sessions" },
  { seq: "#4409217", ts: "22 Jul 09:13:44", actor: "Dr. A. Balogun", actorRole: "PSYCHIATRIST", action: "WRITE", target: "clinical_reviews" },
  { seq: "#4409216", ts: "22 Jul 09:02:10", actor: "Cmdr. B. Suleiman", actorRole: "AGENCY_ADMIN", action: "EXPORT", target: "certificates" },
  { seq: "#4409215", ts: "22 Jul 08:58:33", actor: "O. Faronbi", actorRole: "SYSTEM_ADMIN", action: "BREAK_GLASS", target: "clinical_reviews" },
  { seq: "#4409214", ts: "22 Jul 08:51:07", actor: "Dr. N. Adekunle", actorRole: "CLINICAL_LEAD", action: "READ", target: "clinical_reviews" },
  { seq: "#4409213", ts: "22 Jul 08:40:55", actor: "O. Adeyinka", actorRole: "CENTER_PROCTOR", action: "WRITE", target: "assessment_sessions" },
  { seq: "#4409212", ts: "22 Jul 08:33:21", actor: "Dr. S. Yakubu", actorRole: "PSYCHIATRIST", action: "READ", target: "audio_payloads" },
  { seq: "#4409211", ts: "22 Jul 08:20:48", actor: "system", actorRole: "SERVICE", action: "WRITE", target: "ai_rubric_outputs" },
];

const ACTION_STYLES = {
  READ: { bg: "#eef0ef", color: "#4a514c" },
  WRITE: { bg: "#1B733914", color: "#1B7339" },
  EXPORT: { bg: "#b8791f14", color: "#b8791f" },
  BREAK_GLASS: { bg: "#b83a2f14", color: "#b83a2f" },
};

function generateFakeHash(seq: string) {
  const num = parseInt(seq.slice(1), 10) || 4409218;
  const part1 = ((num * 2654435761) >>> 0).toString(16).padStart(8, "0");
  const part2 = ((num * 40503) >>> 0).toString(16).slice(0, 6);
  return `sha256:${part1}…${part2}`;
}

export default function SystemAdminPortalPage() {
  const [tab, setTab] = useState<AdminTab>("health");
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  // Health State: Failed sync payloads
  const [failedSync, setFailedSync] = useState<string[]>(["p1", "p2", "p3"]);

  // Users State
  const [users, setUsers] = useState<UserRecord[]>(INITIAL_USERS);
  const [showProvision, setShowProvision] = useState(false);
  const [newUserName, setNewUserName] = useState("");
  const [newUserEmail, setNewUserEmail] = useState("");
  const [selectedRole, setSelectedRole] = useState<PlatformRole>("PSYCHIATRIST");
  const [newUserScope, setNewUserScope] = useState("LAG-04 · Ikeja Center");
  const [mfaEnforced, setMfaEnforced] = useState(true);

  // Centers State
  const [centers, setCenters] = useState<CenterRecord[]>(INITIAL_CENTERS);
  const [showCenterConfig, setShowCenterConfig] = useState(false);
  const [newCenterName, setNewCenterName] = useState("");
  const [newCenterAddress, setNewCenterAddress] = useState("");
  const [newCenterState, setNewCenterState] = useState("");
  const [newCenterStations, setNewCenterStations] = useState("");
  const [newCenterProctor, setNewCenterProctor] = useState("");

  // Audit Trail State
  const [auditSearch, setAuditSearch] = useState("");
  const [actionFilter, setActionFilter] = useState("ALL");

  // Break-Glass Protocol Modal State
  const [showBreakGlass, setShowBreakGlass] = useState(false);
  const [bgUuid, setBgUuid] = useState("");
  const [bgBasis, setBgBasis] = useState("SUBPOENA");
  const [bgRef, setBgRef] = useState("");
  const [bgJustification, setBgJustification] = useState("");
  const [bgPassword, setBgPassword] = useState("");
  const [bgMfa, setBgMfa] = useState("");

  // Toast Notification State
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3400);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const handleRetrySync = (id: string) => {
    setFailedSync((prev) => prev.filter((x) => x !== id));
    setToast(`Sync retry triggered for ${id}.`);
  };

  const handleCreateUser = () => {
    if (!newUserName.trim() || !newUserEmail.trim()) return;
    const created: UserRecord = {
      name: newUserName,
      email: newUserEmail,
      role: selectedRole,
      scope: newUserScope,
      mfa: mfaEnforced ? "ON" : "OFF",
      status: "Active",
    };
    setUsers([created, ...users]);
    setShowProvision(false);
    setNewUserName("");
    setNewUserEmail("");
    setToast("User created — invite email sent.");
  };

  const handleRegenKey = (name: string) => {
    setToast(`New edge API key generated for ${name}.`);
  };

  const handleSaveCenter = () => {
    if (!newCenterName.trim()) return;
    const newC: CenterRecord = {
      name: newCenterName,
      address: newCenterAddress || "Main Street, LGA",
      stations: parseInt(newCenterStations, 10) || 25,
      state: "ONLINE",
      dot: "#1B7339",
      keyPreview: `edge_${newCenterName.slice(0, 3).toUpperCase()}_••••${Math.floor(
        1000 + Math.random() * 9000
      )}`,
    };
    setCenters([...centers, newC]);
    setShowCenterConfig(false);
    setNewCenterName("");
    setNewCenterAddress("");
    setToast("Center accredited and edge key issued.");
  };

  const handleAuthorizeBreakGlass = () => {
    if (!isBgValid) return;
    setShowBreakGlass(false);
    setBgUuid("");
    setBgRef("");
    setBgJustification("");
    setBgPassword("");
    setBgMfa("");
    setToast("Break-glass authorized — 30-min token issued; Medical Director + Clinical Lead alerted.");
  };

  const isBgValid =
    bgUuid.trim().length > 0 &&
    bgRef.trim().length > 0 &&
    bgJustification.length >= 150 &&
    bgPassword.trim().length > 0 &&
    bgMfa.length >= 6;

  const filteredAudit = AUDIT_TRAIL.filter((a) => {
    const matchAction = actionFilter === "ALL" || a.action === actionFilter;
    const q = auditSearch.toLowerCase();
    const matchSearch =
      !q || a.actor.toLowerCase().includes(q) || a.target.toLowerCase().includes(q);
    return matchAction && matchSearch;
  });

  const FS_DATA: Record<string, { id: string; center: string; type: string; failedAt: string }> = {
    p1: { id: "pld_9f21c", center: "LAG-04 Ikeja", type: "audio_payload", failedAt: "09:11:04" },
    p2: { id: "pld_7a83b", center: "KAN-02 Kano", type: "survey_batch", failedAt: "08:47:22" },
    p3: { id: "pld_2c55e", center: "PHC-01 P.H.", type: "audio_payload", failedAt: "08:30:19" },
  };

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
          SYSTEM ADMIN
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
                SYSTEM ADMIN PORTAL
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
            { id: "health", code: "SYS-01", label: "Infrastructure Health" },
            { id: "users", code: "SYS-02", label: "User Provisioning" },
            { id: "centers", code: "SYS-03", label: "Center Accreditation" },
            { id: "audit", code: "SYS-04", label: "Audit Trail" },
          ].map((item) => (
            <button
              key={item.id}
              onClick={() => {
                setTab(item.id as AdminTab);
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

        {/* Break-Glass Red Button */}
        <button
          onClick={() => {
            setShowBreakGlass(true);
            setIsSidebarOpen(false);
          }}
          className="w-full text-left bg-[#b83a2f18] hover:bg-[#b83a2f30] border border-[#b83a2f55] rounded-[2px] text-[#e8887d] p-3 mt-3 font-heading font-semibold text-[12.5px] transition-colors cursor-pointer"
        >
          <div className="text-[10.5px] tracking-[0.08em] text-[#e8887d]">
            SYS-05
          </div>
          <div className="mt-0.5 flex items-center gap-1.5">
            <span>&#9888;</span> Break-Glass Access
          </div>
        </button>

        <div className="mt-auto pt-4 border-t border-[#ffffff14] text-[11px] text-[#5c635e] leading-relaxed">
          O. Faronbi (DevOps)<br />
          role: <span className="text-[#8a908c]">SYSTEM_ADMIN</span><br />
          MFA verified
        </div>
      </aside>

      {/* MAIN CONTENT */}
      <main className="flex-1 min-w-0 relative">
        {/* ============ SYS-01: INFRASTRUCTURE HEALTH ============ */}
        {tab === "health" && (
          <div className="p-8 lg:p-10">
            <div className="flex justify-between items-end flex-wrap gap-4">
              <div>
                <div className="text-[11px] tracking-[0.16em] text-[#1B7339] font-semibold font-heading uppercase">
                  SYS-01 &middot; PLATFORM INFRASTRUCTURE &amp; HEALTH
                </div>
                <h1 className="font-heading font-bold text-3xl text-[#121814] mt-2 tracking-[-0.01em]">
                  System Health
                </h1>
              </div>

              <div className="flex items-center gap-2 text-[11.5px] text-[#1B7339] border border-[#1B733955] bg-[#1B733912] px-3.5 py-1.5 rounded-[2px]">
                <span className="w-1.5 h-1.5 rounded-full bg-[#1B7339] animate-ping" />
                <span>polling status &bull; every 10s</span>
              </div>
            </div>

            {/* Status Cards */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-[1px] bg-[#e2e5e3] border border-[#e2e5e3] rounded-[3px] overflow-hidden mt-6">
              <div className="bg-white p-4.5">
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-[#1B7339]" />
                  <span className="text-[12px] text-[#6a716c]">Cloud DB</span>
                </div>
                <div className="font-heading font-bold text-xl text-[#1B7339] mt-2">Healthy</div>
                <div className="text-[11.5px] text-[#8a908c] mt-0.5">p50 12ms &bull; 99.99%</div>
              </div>

              <div className="bg-white p-4.5">
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-[#b8791f]" />
                  <span className="text-[12px] text-[#6a716c]">Center Edge Connectivity</span>
                </div>
                <div className="font-heading font-bold text-xl text-[#b8791f] mt-2">
                  3 / 4 online
                </div>
                <div className="text-[11.5px] text-[#8a908c] mt-0.5">PHC-01 offline</div>
              </div>

              <div className="bg-white p-4.5">
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-[#1B7339]" />
                  <span className="text-[12px] text-[#6a716c]">Audio Upload Pipeline</span>
                </div>
                <div className="font-heading font-bold text-xl text-[#1B7339] mt-2">Nominal</div>
                <div className="text-[11.5px] text-[#8a908c] mt-0.5">2 payloads queued</div>
              </div>

              <div className="bg-white p-4.5">
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-[#1B7339]" />
                  <span className="text-[12px] text-[#6a716c]">LLM API Latency</span>
                </div>
                <div className="font-heading font-bold text-xl text-[#121814] mt-2">1.8s</div>
                <div className="text-[11.5px] text-[#8a908c] mt-0.5">rubric synthesis p95</div>
              </div>
            </div>

            {/* Request Throughput Histogram */}
            <div className="bg-white border border-[#e2e5e3] rounded-[4px] p-6 mt-6 shadow-sm">
              <div className="font-heading font-semibold text-[14px] text-[#121814] mb-4">
                API Request Throughput
              </div>
              <div className="flex items-end gap-1.5 h-32">
                {Array.from({ length: 24 }).map((_, i) => {
                  const h = 20 + Math.round((Math.abs(Math.sin(i * 0.5)) * 0.7 + (i / 24) * 0.3) * 105);
                  return (
                    <div
                      key={i}
                      className="flex-1 rounded-[1px]"
                      style={{ height: `${h}px`, backgroundColor: i >= 22 ? "#1B7339" : "#c9cdca" }}
                    />
                  );
                })}
              </div>
              <div className="flex justify-between text-[10.5px] text-[#8a908c] mt-2">
                <span>&minus;60 min</span>
                <span>&minus;40 min</span>
                <span>&minus;20 min</span>
                <span>now</span>
              </div>
            </div>

            {/* Failed Sync Queue Table */}
            <div className="bg-white border border-[#e2e5e3] rounded-[4px] mt-6 overflow-hidden shadow-sm">
              <div className="p-4 border-b border-[#e2e5e3] font-heading font-semibold text-[14px] text-[#121814]">
                Failed Sync Queue
              </div>
              <div className="grid grid-cols-12 gap-2 px-5 py-3 border-b border-[#e2e5e3] text-[11px] font-semibold tracking-wider text-[#6a716c] uppercase">
                <div className="col-span-3">PAYLOAD ID</div>
                <div className="col-span-3">ORIGIN CENTER</div>
                <div className="col-span-3">TYPE</div>
                <div className="col-span-3 text-right">FAILED AT / ACTION</div>
              </div>

              {failedSync.map((id) => {
                const item = FS_DATA[id];
                if (!item) return null;
                return (
                  <div
                    key={id}
                    className="grid grid-cols-12 gap-2 px-5 py-3.5 border-b border-[#e2e5e3] items-center text-[13px]"
                  >
                    <div className="col-span-3 font-heading font-semibold text-[12.5px] text-[#121814]">
                      {item.id}
                    </div>
                    <div className="col-span-3 text-[#4a514c]">{item.center}</div>
                    <div className="col-span-3 text-[#4a514c]">{item.type}</div>
                    <div className="col-span-3 text-right flex items-center justify-end gap-3">
                      <span className="text-[12.5px] text-[#b83a2f]">{item.failedAt}</span>
                      <button
                        onClick={() => handleRetrySync(id)}
                        className="bg-[#121814] hover:bg-black text-white px-3 py-1.5 rounded-[2px] text-[12px] font-semibold cursor-pointer transition-colors"
                      >
                        Retry Sync
                      </button>
                    </div>
                  </div>
                );
              })}

              {failedSync.length === 0 && (
                <div className="p-7 text-center text-[13px] text-[#1B7339] font-semibold">
                  All payloads synced &mdash; queue clear.
                </div>
              )}
            </div>
          </div>
        )}

        {/* ============ SYS-02: USER LIFECYCLE ============ */}
        {tab === "users" && (
          <div className="p-8 lg:p-10">
            <div className="flex justify-between items-start flex-wrap gap-4">
              <div>
                <div className="text-[11px] tracking-[0.16em] text-[#1B7339] font-semibold font-heading uppercase">
                  SYS-02 &middot; USER LIFECYCLE &amp; ROLE PROVISIONING
                </div>
                <h1 className="font-heading font-bold text-3xl text-[#121814] mt-2 tracking-[-0.01em]">
                  User Directory
                </h1>
              </div>

              <button
                onClick={() => setShowProvision(true)}
                className="bg-[#1B7339] hover:bg-[#12562b] text-white px-4.5 py-2.5 rounded-[2px] text-[13px] font-semibold cursor-pointer transition-colors"
              >
                Provision User
              </button>
            </div>

            {/* Users Directory Table */}
            <div className="bg-white border border-[#e2e5e3] rounded-[4px] mt-6 overflow-hidden shadow-sm">
              <div className="grid grid-cols-12 gap-2 px-5 py-3 border-b border-[#e2e5e3] text-[11px] font-semibold tracking-wider text-[#6a716c] uppercase">
                <div className="col-span-3">USER</div>
                <div className="col-span-3">EMAIL</div>
                <div className="col-span-2">ROLE</div>
                <div className="col-span-2">CENTER / AGENCY</div>
                <div className="col-span-1">MFA</div>
                <div className="col-span-1 text-right">STATUS</div>
              </div>

              {users.map((u, idx) => {
                const style = ROLE_STYLES[u.role];
                return (
                  <div
                    key={idx}
                    className="grid grid-cols-12 gap-2 px-5 py-3.5 border-b border-[#e2e5e3] items-center text-[12.5px]"
                  >
                    <div className="col-span-3 font-heading font-semibold text-[13px] text-[#121814]">
                      {u.name}
                    </div>
                    <div className="col-span-3 text-[#6a716c]">{u.email}</div>
                    <div className="col-span-2">
                      <span
                        className="text-[10px] font-bold tracking-wider px-2 py-0.5 rounded-[2px] uppercase font-heading"
                        style={{ backgroundColor: style.bg, color: style.color }}
                      >
                        {u.role}
                      </span>
                    </div>
                    <div className="col-span-2 text-[#4a514c]">{u.scope}</div>
                    <div
                      className="col-span-1 font-semibold"
                      style={{ color: u.mfa === "ON" ? "#1B7339" : "#8a908c" }}
                    >
                      {u.mfa}
                    </div>
                    <div
                      className="col-span-1 text-right font-semibold"
                      style={{ color: u.status === "Active" ? "#1B7339" : "#b83a2f" }}
                    >
                      {u.status}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ============ SYS-03: CENTER ACCREDITATION ============ */}
        {tab === "centers" && (
          <div className="p-8 lg:p-10">
            <div className="flex justify-between items-start flex-wrap gap-4">
              <div>
                <div className="text-[11px] tracking-[0.16em] text-[#1B7339] font-semibold font-heading uppercase">
                  SYS-03 &middot; CBT CENTER ACCREDITATION &amp; API KEYS
                </div>
                <h1 className="font-heading font-bold text-3xl text-[#121814] mt-2 tracking-[-0.01em]">
                  Accredited Centers
                </h1>
              </div>

              <button
                onClick={() => setShowCenterConfig(true)}
                className="bg-[#1B7339] hover:bg-[#12562b] text-white px-4.5 py-2.5 rounded-[2px] text-[13px] font-semibold cursor-pointer transition-colors"
              >
                Accredit New Center
              </button>
            </div>

            {/* Centers Cards Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mt-6">
              {centers.map((c, idx) => (
                <div
                  key={idx}
                  className="bg-white border border-[#e2e5e3] rounded-[4px] p-5 shadow-sm flex flex-col justify-between"
                >
                  <div>
                    <div className="flex justify-between items-start">
                      <div>
                        <div className="font-heading font-bold text-base text-[#121814]">
                          {c.name}
                        </div>
                        <div className="text-[12px] text-[#6a716c] mt-1">{c.address}</div>
                      </div>
                      <span
                        className="w-2 h-2 rounded-full shrink-0 mt-1.5"
                        style={{ backgroundColor: c.dot }}
                      />
                    </div>

                    <div className="flex gap-5 mt-4 pt-3.5 border-t border-[#eef0ef]">
                      <div>
                        <div className="font-heading font-bold text-lg">{c.stations}</div>
                        <div className="text-[11px] text-[#8a908c]">stations</div>
                      </div>
                      <div>
                        <div
                          className="font-heading font-bold text-lg"
                          style={{ color: c.dot }}
                        >
                          {c.state}
                        </div>
                        <div className="text-[11px] text-[#8a908c]">edge status</div>
                      </div>
                    </div>

                    <div className="mt-3 text-[11px] text-[#8a908c] font-mono">
                      key: {c.keyPreview}
                    </div>
                  </div>

                  <button
                    onClick={() => handleRegenKey(c.name)}
                    className="w-full mt-3 bg-transparent border border-[#c9cdca] hover:border-[#121814] text-[#121814] p-2 rounded-[2px] text-[12px] font-semibold cursor-pointer transition-colors"
                  >
                    Generate Edge API Key
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ============ SYS-04: AUDIT TRAIL ============ */}
        {tab === "audit" && (
          <div className="p-8 lg:p-10">
            <div className="text-[11px] tracking-[0.16em] text-[#1B7339] font-semibold font-heading uppercase">
              SYS-04 &middot; CRYPTOGRAPHIC AUDIT TRAIL INSPECTOR
            </div>
            <h1 className="font-heading font-bold text-3xl text-[#121814] mt-2 tracking-[-0.01em]">
              Audit Trail
            </h1>

            {/* Hash Chain Status Banner */}
            <div className="mt-4 flex items-center justify-between gap-3 flex-wrap bg-[#1B733910] border border-[#1B733945] px-4 py-3 rounded-[2px]">
              <div className="flex items-center gap-2.5">
                <span className="font-heading font-bold text-[#1B7339]">&#10003;</span>
                <span className="text-[12.5px] text-[#155e2e] font-semibold">
                  Cryptographic Hash Chain Verified &mdash; Audit Log Intact (Zero Modifications Detected)
                </span>
              </div>
              <button
                onClick={() =>
                  setToast("Hash chain recalculated Row 1 → present — intact.")
                }
                className="bg-transparent border border-[#1B733945] hover:bg-[#1B733922] text-[#155e2e] px-3.5 py-1.5 rounded-[2px] text-[12px] font-semibold cursor-pointer transition-colors"
              >
                Verify Hash Chain
              </button>
            </div>

            {/* Search & Action Filter */}
            <div className="flex gap-2.5 mt-5 flex-wrap">
              <input
                type="text"
                value={auditSearch}
                onChange={(e) => setAuditSearch(e.target.value)}
                placeholder="Search by actor ID or target record…"
                className="flex-1 min-w-[220px] bg-white border border-[#c9cdca] rounded-[2px] px-3.5 py-2.5 text-[13.5px] text-[#121814] focus:outline-none focus:border-[#1B7339]"
              />
              <select
                value={actionFilter}
                onChange={(e) => setActionFilter(e.target.value)}
                className="bg-white border border-[#c9cdca] rounded-[2px] px-3.5 py-2.5 text-[13.5px] text-[#121814] cursor-pointer focus:outline-none focus:border-[#1B7339]"
              >
                <option value="ALL">All Actions</option>
                <option value="READ">READ</option>
                <option value="WRITE">WRITE</option>
                <option value="EXPORT">EXPORT</option>
                <option value="BREAK_GLASS">BREAK_GLASS</option>
              </select>
            </div>

            {/* Audit Table */}
            <div className="bg-white border border-[#e2e5e3] rounded-[4px] mt-5 overflow-hidden shadow-sm">
              <div className="grid grid-cols-12 gap-2 px-5 py-3 border-b border-[#e2e5e3] text-[11px] font-semibold tracking-wider text-[#6a716c] uppercase">
                <div className="col-span-1">SEQ</div>
                <div className="col-span-2">TIMESTAMP (WAT)</div>
                <div className="col-span-3">ACTOR</div>
                <div className="col-span-2">ACTION</div>
                <div className="col-span-2">TARGET TABLE</div>
                <div className="col-span-2 text-right">HASH</div>
              </div>

              {filteredAudit.map((a) => {
                const style = ACTION_STYLES[a.action];
                return (
                  <div
                    key={a.seq}
                    className="grid grid-cols-12 gap-2 px-5 py-3.5 border-b border-[#e2e5e3] items-center text-[12px]"
                  >
                    <div className="col-span-1 font-heading font-semibold text-[#121814]">
                      {a.seq}
                    </div>
                    <div className="col-span-2 text-[#6a716c]">{a.ts}</div>
                    <div className="col-span-3">
                      <div className="font-semibold text-[#121814]">{a.actor}</div>
                      <div className="text-[10.5px] text-[#8a908c]">{a.actorRole}</div>
                    </div>
                    <div className="col-span-2">
                      <span
                        className="text-[10px] font-bold tracking-wider px-2 py-0.5 rounded-[2px] uppercase font-heading"
                        style={{ backgroundColor: style.bg, color: style.color }}
                      >
                        {a.action}
                      </span>
                    </div>
                    <div className="col-span-2 text-[#4a514c] font-mono text-[11.5px]">
                      {a.target}
                    </div>
                    <div className="col-span-2 text-right font-mono text-[10.5px] text-[#8a908c] truncate">
                      {generateFakeHash(a.seq)}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </main>

      {/* PROVISION USER DRAWER */}
      {showProvision && (
        <div className="fixed inset-0 z-40 flex justify-end">
          <div
            onClick={() => setShowProvision(false)}
            className="absolute inset-0 bg-[#12181466] backdrop-blur-xs"
          />
          <div className="relative w-full max-w-md bg-white border-l border-[#e2e5e3] p-7 overflow-y-auto z-50 text-[#121814] shadow-2xl flex flex-col justify-between animate-rise">
            <div>
              <div className="text-[11px] tracking-[0.16em] text-[#1B7339] font-semibold font-heading uppercase">
                PROVISION USER
              </div>
              <h2 className="font-heading font-bold text-xl mt-2 mb-5">
                New User Account
              </h2>

              <div className="space-y-4">
                <div>
                  <label className="block text-[11px] tracking-[0.1em] text-[#6a716c] font-semibold uppercase mb-1">
                    FULL NAME
                  </label>
                  <input
                    type="text"
                    value={newUserName}
                    onChange={(e) => setNewUserName(e.target.value)}
                    placeholder="e.g. Dr. A. Okafor"
                    className="w-full bg-white border border-[#c9cdca] rounded-[2px] p-3 text-[13.5px] text-[#121814] focus:outline-none focus:border-[#1B7339]"
                  />
                </div>

                <div>
                  <label className="block text-[11px] tracking-[0.1em] text-[#6a716c] font-semibold uppercase mb-1">
                    EMAIL
                  </label>
                  <input
                    type="email"
                    value={newUserEmail}
                    onChange={(e) => setNewUserEmail(e.target.value)}
                    placeholder="name@agency.gov.ng"
                    className="w-full bg-white border border-[#c9cdca] rounded-[2px] p-3 text-[13.5px] text-[#121814] focus:outline-none focus:border-[#1B7339]"
                  />
                </div>

                <div>
                  <label className="block text-[11px] tracking-[0.1em] text-[#6a716c] font-semibold uppercase mb-2">
                    ROLE
                  </label>
                  <div className="space-y-2">
                    {ALL_ROLES.map((r) => {
                      const selected = selectedRole === r;
                      return (
                        <label
                          key={r}
                          className={`flex items-center gap-2.5 p-2.5 border rounded-[2px] text-[13px] cursor-pointer transition-colors ${
                            selected
                              ? "border-[#1B7339] bg-[#1B733908]"
                              : "border-[#e2e5e3] bg-white"
                          }`}
                        >
                          <input
                            type="radio"
                            name="role"
                            checked={selected}
                            onChange={() => setSelectedRole(r)}
                            className="accent-[#1B7339]"
                          />
                          <span>{r}</span>
                        </label>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] tracking-[0.1em] text-[#6a716c] font-semibold uppercase mb-1">
                    SCOPE (CENTER / AGENCY)
                  </label>
                  <select
                    value={newUserScope}
                    onChange={(e) => setNewUserScope(e.target.value)}
                    className="w-full bg-white border border-[#c9cdca] rounded-[2px] p-3 text-[13.5px] text-[#121814] cursor-pointer focus:outline-none focus:border-[#1B7339]"
                  >
                    <option>LAG-04 &bull; Ikeja Center</option>
                    <option>ABJ-01 &bull; Abuja Central Hub</option>
                    <option>NPF Lagos Command</option>
                  </select>
                </div>

                <label className="flex items-center gap-2.5 text-[13px] text-[#4a514c] cursor-pointer pt-1">
                  <input
                    type="checkbox"
                    checked={mfaEnforced}
                    onChange={(e) => setMfaEnforced(e.target.checked)}
                    className="accent-[#1B7339]"
                  />
                  <span>Enforce MFA on this account</span>
                </label>
              </div>
            </div>

            <div className="sticky bottom-0 pt-4 bg-white border-t border-[#e2e5e3] flex justify-end gap-2.5 mt-6">
              <button
                onClick={() => setShowProvision(false)}
                className="bg-transparent border border-[#c9cdca] text-[#121814] px-4 py-2.5 rounded-[2px] text-[13px] font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={handleCreateUser}
                className="bg-[#1B7339] hover:bg-[#12562b] text-white px-5 py-2.5 rounded-[2px] text-[13px] font-semibold cursor-pointer transition-colors"
              >
                Create &amp; Send Invite
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ACCREDIT CENTER DRAWER */}
      {showCenterConfig && (
        <div className="fixed inset-0 z-40 flex justify-end">
          <div
            onClick={() => setShowCenterConfig(false)}
            className="absolute inset-0 bg-[#12181466] backdrop-blur-xs"
          />
          <div className="relative w-full max-w-md bg-white border-l border-[#e2e5e3] p-7 overflow-y-auto z-50 text-[#121814] shadow-2xl flex flex-col justify-between animate-rise">
            <div>
              <div className="text-[11px] tracking-[0.16em] text-[#1B7339] font-semibold font-heading uppercase">
                CENTER CONFIGURATION
              </div>
              <h2 className="font-heading font-bold text-xl mt-2 mb-5">
                Accredit CBT Center
              </h2>

              <div className="space-y-4">
                <div>
                  <label className="block text-[11px] tracking-[0.1em] text-[#6a716c] font-semibold uppercase mb-1">
                    CENTER NAME
                  </label>
                  <input
                    type="text"
                    value={newCenterName}
                    onChange={(e) => setNewCenterName(e.target.value)}
                    placeholder="e.g. Port Harcourt GRA Center"
                    className="w-full bg-white border border-[#c9cdca] rounded-[2px] p-3 text-[13.5px] text-[#121814] focus:outline-none focus:border-[#1B7339]"
                  />
                </div>

                <div>
                  <label className="block text-[11px] tracking-[0.1em] text-[#6a716c] font-semibold uppercase mb-1">
                    PHYSICAL ADDRESS
                  </label>
                  <input
                    type="text"
                    value={newCenterAddress}
                    onChange={(e) => setNewCenterAddress(e.target.value)}
                    placeholder="Street, city"
                    className="w-full bg-white border border-[#c9cdca] rounded-[2px] p-3 text-[13.5px] text-[#121814] focus:outline-none focus:border-[#1B7339]"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] tracking-[0.1em] text-[#6a716c] font-semibold uppercase mb-1">
                      STATE
                    </label>
                    <input
                      type="text"
                      value={newCenterState}
                      onChange={(e) => setNewCenterState(e.target.value)}
                      placeholder="Rivers"
                      className="w-full bg-white border border-[#c9cdca] rounded-[2px] p-3 text-[13.5px] text-[#121814] focus:outline-none focus:border-[#1B7339]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] tracking-[0.1em] text-[#6a716c] font-semibold uppercase mb-1">
                      STATIONS
                    </label>
                    <input
                      type="number"
                      value={newCenterStations}
                      onChange={(e) => setNewCenterStations(e.target.value)}
                      placeholder="50"
                      className="w-full bg-white border border-[#c9cdca] rounded-[2px] p-3 text-[13.5px] text-[#121814] focus:outline-none focus:border-[#1B7339]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] tracking-[0.1em] text-[#6a716c] font-semibold uppercase mb-1">
                    PROCTOR MANAGER EMAIL
                  </label>
                  <input
                    type="email"
                    value={newCenterProctor}
                    onChange={(e) => setNewCenterProctor(e.target.value)}
                    placeholder="proctor@center.ng"
                    className="w-full bg-white border border-[#c9cdca] rounded-[2px] p-3 text-[13.5px] text-[#121814] focus:outline-none focus:border-[#1B7339]"
                  />
                </div>
              </div>
            </div>

            <div className="sticky bottom-0 pt-4 bg-white border-t border-[#e2e5e3] flex justify-end gap-2.5 mt-6">
              <button
                onClick={() => setShowCenterConfig(false)}
                className="bg-transparent border border-[#c9cdca] text-[#121814] px-4 py-2.5 rounded-[2px] text-[13px] font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={handleSaveCenter}
                className="bg-[#1B7339] hover:bg-[#12562b] text-white px-5 py-2.5 rounded-[2px] text-[13px] font-semibold cursor-pointer transition-colors"
              >
                Accredit Center
              </button>
            </div>
          </div>
        </div>
      )}

      {/* SYS-05: BREAK-GLASS ACCESS MODAL */}
      {showBreakGlass && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#12181490] backdrop-blur-xs">
          <div className="bg-white rounded-[4px] border-2 border-[#b83a2f] max-w-xl w-full text-[#121814] shadow-2xl animate-rise max-h-[90vh] overflow-y-auto">
            <div className="bg-[#b83a2f] text-white p-5 flex items-center gap-3">
              <span className="font-heading font-bold text-xl">&#9888;</span>
              <h2 className="font-heading font-bold text-base tracking-wide uppercase">
                EMERGENCY BREAK-GLASS PROTOCOL &mdash; HIGH-SECURITY ACTION
              </h2>
            </div>

            <div className="p-6 space-y-4">
              <div>
                <label className="block text-[11px] tracking-[0.1em] text-[#6a716c] font-semibold uppercase mb-1">
                  TARGET CASE UUID
                </label>
                <input
                  type="text"
                  value={bgUuid}
                  onChange={(e) => setBgUuid(e.target.value)}
                  placeholder="e.g. 7f3c9a2e-…-clinical_reviews"
                  className="w-full bg-white border border-[#c9cdca] rounded-[2px] p-3 font-mono text-[13px] text-[#121814] focus:outline-none focus:border-[#b83a2f]"
                />
              </div>

              <div>
                <label className="block text-[11px] tracking-[0.1em] text-[#6a716c] font-semibold uppercase mb-1">
                  LEGAL / OFFICIAL BASIS
                </label>
                <select
                  value={bgBasis}
                  onChange={(e) => setBgBasis(e.target.value)}
                  className="w-full bg-white border border-[#c9cdca] rounded-[2px] p-3 text-[13.5px] text-[#121814] cursor-pointer focus:outline-none focus:border-[#b83a2f]"
                >
                  <option value="SUBPOENA">Court Subpoena</option>
                  <option value="IA">Internal Affairs Investigation</option>
                  <option value="RECOVERY">Critical System Recovery</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] tracking-[0.1em] text-[#6a716c] font-semibold uppercase mb-1">
                  WARRANT / DOCUMENT REFERENCE NO.
                </label>
                <input
                  type="text"
                  value={bgRef}
                  onChange={(e) => setBgRef(e.target.value)}
                  placeholder="e.g. FHC/L/CS/0442/2026"
                  className="w-full bg-white border border-[#c9cdca] rounded-[2px] p-3 text-[13.5px] text-[#121814] focus:outline-none focus:border-[#b83a2f]"
                />
              </div>

              <div>
                <label className="block text-[11px] tracking-[0.1em] text-[#6a716c] font-semibold uppercase mb-1">
                  DETAILED JUSTIFICATION (MIN. 150 CHARACTERS)
                </label>
                <textarea
                  value={bgJustification}
                  onChange={(e) => setBgJustification(e.target.value)}
                  placeholder="State the full legal and operational basis for this emergency access…"
                  className="w-full min-h-[100px] bg-white border border-[#c9cdca] rounded-[2px] p-3 text-[13px] focus:outline-none focus:border-[#b83a2f]"
                />
                <div
                  className="text-[11.5px] mt-1 font-mono"
                  style={{ color: bgJustification.length >= 150 ? "#1B7339" : "#8a908c" }}
                >
                  {bgJustification.length} / 150 characters minimum
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 pt-3 border-t border-[#e2e5e3]">
                <div>
                  <label className="block text-[11px] tracking-[0.1em] text-[#6a716c] font-semibold uppercase mb-1">
                    RE-ENTER PASSWORD
                  </label>
                  <input
                    type="password"
                    value={bgPassword}
                    onChange={(e) => setBgPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full bg-white border border-[#c9cdca] rounded-[2px] p-3 text-[13.5px] text-[#121814] focus:outline-none focus:border-[#b83a2f]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] tracking-[0.1em] text-[#6a716c] font-semibold uppercase mb-1">
                    MFA CODE
                  </label>
                  <input
                    type="text"
                    value={bgMfa}
                    onChange={(e) => setBgMfa(e.target.value)}
                    placeholder="000000"
                    className="w-full bg-white border border-[#c9cdca] rounded-[2px] p-3 font-mono tracking-widest text-[13.5px] text-[#121814] focus:outline-none focus:border-[#b83a2f]"
                  />
                </div>
              </div>

              <div className="bg-[#b83a2f10] border border-[#b83a2f45] rounded-[2px] p-3 text-[11.5px] text-[#7a241c] leading-relaxed">
                This action bypasses RLS for the specified record only. Every scroll, view, and click during the 30-minute session is recorded. The Medical Director and Clinical Lead receive an immediate SMS + email alert.
              </div>
            </div>

            <div className="p-4 px-6 border-t border-[#e2e5e3] flex justify-end gap-2.5">
              <button
                onClick={() => setShowBreakGlass(false)}
                className="bg-transparent border border-[#c9cdca] text-[#121814] px-4 py-2 rounded-[2px] text-[13px] font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={handleAuthorizeBreakGlass}
                disabled={!isBgValid}
                className={`px-5 py-2 rounded-[2px] text-[13px] font-semibold text-white transition-colors ${
                  isBgValid
                    ? "bg-[#b83a2f] hover:bg-[#8f2a22] cursor-pointer"
                    : "bg-[#c9cdca] cursor-not-allowed"
                }`}
              >
                Authorize &amp; Break Glass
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
