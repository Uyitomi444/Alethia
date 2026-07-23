"use client";

import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import React, { useState } from "react";

type NavTab = "checkin" | "hall";

interface Candidate {
  name: string;
  rank: string;
  svc: string;
  agency: string;
  window: string;
}

const ROSTER: Candidate[] = [
  {
    name: "Insp. A. Bello",
    rank: "Inspector",
    svc: "NPF/AR/118432",
    agency: "Nigeria Police Force",
    window: "21 Jul 2026, 13:00–16:00 WAT",
  },
  {
    name: "Sgt. O. Chukwu",
    rank: "Sergeant",
    svc: "NPF/AR/204918",
    agency: "Nigeria Police Force",
    window: "21 Jul 2026, 13:00–16:00 WAT",
  },
  {
    name: "Cpl. E. Danjuma",
    rank: "Corporal",
    svc: "NSCDC/FCT/88319",
    agency: "Civil Defence Corps",
    window: "21 Jul 2026, 14:00–17:00 WAT",
  },
  {
    name: "Sub-Insp. M. Suleiman",
    rank: "Sub-Inspector",
    svc: "NPF/AR/301294",
    agency: "Nigeria Police Force",
    window: "21 Jul 2026, 14:00–17:00 WAT",
  },
];

type StationStatus =
  | "Idle"
  | "PIN Entry"
  | "In Questionnaire"
  | "Voice Recording"
  | "Syncing Payload"
  | "Completed"
  | "Offline / Disconnected";

interface StationItem {
  id: string;
  officer: string;
  svc: string;
  status: StationStatus;
  elapsed: string;
}

const INITIAL_STATIONS: StationItem[] = [
  { id: "PC-01", officer: "Sgt. O. Chukwu", svc: "NPF/22103", status: "Completed", elapsed: "04:12" },
  { id: "PC-02", officer: "Insp. F. Yusuf", svc: "NSCDC/8841", status: "In Questionnaire", elapsed: "18:40" },
  { id: "PC-03", officer: "ASP T. Adeyemi", svc: "NPF/55210", status: "Voice Recording", elapsed: "22:05" },
  { id: "PC-04", officer: "— unassigned —", svc: "—", status: "Idle", elapsed: "—" },
  { id: "PC-05", officer: "Cpl. M. Danjuma", svc: "NPF/91002", status: "PIN Entry", elapsed: "31:50" },
  { id: "PC-06", officer: "Sgt. K. Eze", svc: "NSCDC/3341", status: "Syncing Payload", elapsed: "09:16" },
  { id: "PC-07", officer: "Insp. B. Okoro", svc: "NPF/12209", status: "In Questionnaire", elapsed: "18:40" },
  { id: "PC-08", officer: "— unassigned —", svc: "—", status: "Idle", elapsed: "—" },
  { id: "PC-09", officer: "DSP R. Lawal", svc: "DSS/4471", status: "Offline / Disconnected", elapsed: "Last ping 47s ago" },
  { id: "PC-10", officer: "Sgt. A. Ibrahim", svc: "NPF/70012", status: "Voice Recording", elapsed: "22:05" },
  { id: "PC-11", officer: "Insp. C. Nwosu", svc: "NPF/28810", status: "Completed", elapsed: "04:12" },
  { id: "PC-12", officer: "— unassigned —", svc: "—", status: "Idle", elapsed: "—" },
];

export default function ProctorPortalPage() {
  const router = useRouter();
  const [tab, setTab] = useState<NavTab>("checkin");
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  // Check-In State
  const [search, setSearch] = useState("");
  const [searchError, setSearchError] = useState("");
  const [match, setMatch] = useState<Candidate | null>(null);
  const [selectedStation, setSelectedStation] = useState("");

  // PIN Modal State
  const [pinModalOpen, setPinModalOpen] = useState(false);
  const [issuedPin, setIssuedPin] = useState("");
  const [issuedStation, setIssuedStation] = useState("");

  // Hall Monitoring State
  const [stations, setStations] = useState<StationItem[]>(INITIAL_STATIONS);
  const [menuOpenId, setMenuOpenId] = useState<string | null>(null);

  // Recovery Modal State
  const [recoveryOpen, setRecoveryOpen] = useState(false);
  const [recoveryStation, setRecoveryStation] = useState<StationItem | null>(null);
  const [recoveryTarget, setRecoveryTarget] = useState("");
  const [recoveryOption, setRecoveryOption] = useState<"A" | "B">("A");

  // Search Function
  const handleSearch = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const q = search.trim().toLowerCase();
    if (!q) {
      setSearchError("Enter a badge/service number or NIN to search.");
      setMatch(null);
      return;
    }
    setSearchError("");
    const found = ROSTER.find(
      (c) =>
        c.svc.toLowerCase().includes(q) ||
        c.name.toLowerCase().includes(q) ||
        c.agency.toLowerCase().includes(q)
    );
    if (found) {
      setMatch(found);
    } else {
      // Default to Insp. A. Bello for demo if search query typed
      setMatch({
        name: search.includes(" ") ? search : `Insp. ${search.toUpperCase()}`,
        rank: "Inspector",
        svc: q.startsWith("npf") || q.startsWith("nscdc") ? q.toUpperCase() : "NPF/AR/118432",
        agency: "Nigeria Police Force",
        window: "21 Jul 2026, 13:00–16:00 WAT",
      });
    }
  };

  const handleGeneratePin = () => {
    if (!match || !selectedStation) return;
    const pin = String(Math.floor(100000 + Math.random() * 900000));
    setIssuedPin(pin);
    setIssuedStation(selectedStation);
    setPinModalOpen(true);
  };

  const handleLaunchOfficerStation = () => {
    if (!match) return;
    const query = new URLSearchParams({
      stationId: issuedStation || "PC-04",
      stationName: `Ikeja Verified Center (${issuedStation || "PC-04"})`,
      officerName: match.name,
      officerRank: match.rank,
      serviceNo: match.svc,
      agency: match.agency,
    }).toString();
    setPinModalOpen(false);
    router.push(`/officer-station?${query}`);
  };

  // Station Actions
  const handlePauseStation = (id: string) => {
    setStations((prev) =>
      prev.map((s) => (s.id === id ? { ...s, status: "Idle" } : s))
    );
    setMenuOpenId(null);
  };

  const handleResetStation = (id: string) => {
    setStations((prev) =>
      prev.map((s) =>
        s.id === id
          ? { ...s, officer: "— unassigned —", svc: "—", status: "Idle", elapsed: "—" }
          : s
      )
    );
    setMenuOpenId(null);
  };

  const handleOpenRecovery = (st: StationItem) => {
    setRecoveryStation(st);
    setMenuOpenId(null);
    setRecoveryOpen(true);
  };

  const handleAuthorizeTransfer = () => {
    if (!recoveryStation || !recoveryTarget) return;
    setStations((prev) =>
      prev.map((s) => {
        if (s.id === recoveryTarget) {
          return {
            ...s,
            officer: recoveryStation.officer,
            svc: recoveryStation.svc,
            status: "Voice Recording",
            elapsed: "12:45",
          };
        }
        if (s.id === recoveryStation.id) {
          return { ...s, officer: "— unassigned —", svc: "—", status: "Idle", elapsed: "—" };
        }
        return s;
      })
    );
    setRecoveryOpen(false);
  };

  // Summary Metrics calculation
  const idleStationsList = stations.filter((s) => s.status === "Idle");
  const activeCount = stations.filter(
    (s) =>
      s.status === "In Questionnaire" ||
      s.status === "Voice Recording" ||
      s.status === "PIN Entry"
  ).length;
  const syncingCount = stations.filter((s) => s.status === "Syncing Payload").length;
  const offlineIdleCount = stations.filter(
    (s) => s.status === "Offline / Disconnected" || s.status === "Idle"
  ).length;

  const getStatusStyle = (status: StationStatus) => {
    switch (status) {
      case "Idle":
        return {
          pillColor: "#8a908c",
          pillBg: "#8a908c14",
          pillBorder: "#8a908c33",
          cardBg: "#ffffff",
          cardBorder: "#e2e5e3",
        };
      case "PIN Entry":
        return {
          pillColor: "#b8791f",
          pillBg: "#b8791f14",
          pillBorder: "#b8791f40",
          cardBg: "#ffffff",
          cardBorder: "#e2e5e3",
        };
      case "In Questionnaire":
        return {
          pillColor: "#1B7339",
          pillBg: "#1B733914",
          pillBorder: "#1B733940",
          cardBg: "#ffffff",
          cardBorder: "#e2e5e3",
        };
      case "Voice Recording":
        return {
          pillColor: "#1B7339",
          pillBg: "#1B733914",
          pillBorder: "#1B733940",
          cardBg: "#ffffff",
          cardBorder: "#1B733955",
        };
      case "Syncing Payload":
        return {
          pillColor: "#2f6db8",
          pillBg: "#2f6db814",
          pillBorder: "#2f6db840",
          cardBg: "#ffffff",
          cardBorder: "#e2e5e3",
        };
      case "Completed":
        return {
          pillColor: "#5c635e",
          pillBg: "#8a908c10",
          pillBorder: "#8a908c26",
          cardBg: "#f8f9fa",
          cardBorder: "#e2e5e3",
        };
      case "Offline / Disconnected":
        return {
          pillColor: "#8f2c22",
          pillBg: "#b83a2f18",
          pillBorder: "#b83a2f55",
          cardBg: "#b83a2f08",
          cardBorder: "#b83a2f55",
        };
    }
  };

  return (
    <div className="min-h-screen bg-[#F8F9FA] text-[#121814] flex flex-col lg:flex-row font-sans selection:bg-[#1B7339] selection:text-white">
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
          PROCTOR PORTAL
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
                PROCTOR PORTAL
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
              setTab("checkin");
              setIsSidebarOpen(false);
            }}
            className={`w-full text-left p-3 rounded-[2px] font-heading font-semibold text-[13px] border-l-2 transition-all cursor-pointer ${
              tab === "checkin"
                ? "bg-[#1B733918] border-[#1B7339] text-[#F8F9FA]"
                : "bg-transparent border-transparent text-[#a7ada9] hover:text-white hover:bg-white/5"
            }`}
          >
            <div className={`text-[10.5px] tracking-[0.08em] ${tab === "checkin" ? "text-[#5fd18a]" : "text-[#5c635e]"}`}>
              PRC-01
            </div>
            <div className="mt-0.5">Center Check-In</div>
          </button>

          <button
            onClick={() => {
              setTab("hall");
              setIsSidebarOpen(false);
            }}
            className={`w-full text-left p-3 rounded-[2px] font-heading font-semibold text-[13px] border-l-2 transition-all cursor-pointer ${
              tab === "hall"
                ? "bg-[#1B733918] border-[#1B7339] text-[#F8F9FA]"
                : "bg-transparent border-transparent text-[#a7ada9] hover:text-white hover:bg-white/5"
            }`}
          >
            <div className={`text-[10.5px] tracking-[0.08em] ${tab === "hall" ? "text-[#5fd18a]" : "text-[#5c635e]"}`}>
              PRC-02
            </div>
            <div className="mt-0.5">Live Hall Monitor</div>
          </button>
        </div>

        <div className="mt-auto pt-4 border-t border-[#ffffff14] text-[11px] text-[#5c635e] leading-relaxed">
          Ikeja Verified Center<br />
          center_id: <span className="text-[#8a908c] font-mono">LAG-04</span><br />
          role: <span className="text-[#8a908c]">CENTER_PROCTOR</span>
        </div>
      </aside>

      {/* MAIN CONTENT AREA */}
      <main className="flex-1 min-w-0">
        {/* ============ PRC-01: CANDIDATE VERIFICATION & CHECK-IN ============ */}
        {tab === "checkin" && (
          <div className="max-w-[960px] mx-auto p-8 lg:p-10">
            <div className="text-[11px] tracking-[0.16em] text-[#1B7339] font-semibold font-heading uppercase">
              PRC-01 &middot; CANDIDATE VERIFICATION
            </div>
            <h1 className="font-heading font-bold text-3xl text-[#121814] mt-2 tracking-[-0.01em]">
              Center Check-In
            </h1>

            <form onSubmit={handleSearch} className="flex gap-2.5 mt-6">
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Enter Service/Badge Number or NIN — e.g. NPF/AR/118432"
                className="flex-1 bg-white border border-[#c9cdca] rounded-[2px] px-4 py-3.5 text-[14px] focus:outline-none focus:border-[#1B7339] text-[#121814]"
              />
              <button
                type="submit"
                className="bg-[#121814] hover:bg-black text-white px-6 py-3.5 rounded-[2px] font-semibold text-[14px] transition-colors cursor-pointer"
              >
                Search Roster
              </button>
            </form>

            {searchError && (
              <div className="mt-3 text-[13px] text-[#8f2c22] font-medium">{searchError}</div>
            )}

            {/* CANDIDATE MATCH CARD */}
            {match && (
              <div className="bg-white border border-[#e2e5e3] rounded-[4px] mt-6 overflow-hidden shadow-sm">
                <div className="flex gap-5 p-7 border-b border-[#e2e5e3] items-start">
                  <div className="w-[76px] h-[76px] shrink-0 rounded-[3px] bg-gradient-to-br from-[#f1f3f2] to-[#f8f9fa] border border-[#e2e5e3] flex items-center justify-center text-[9px] text-[#9aa19c] font-heading tracking-wider">
                    PHOTO
                  </div>
                  <div className="flex-1">
                    <h2 className="font-heading font-bold text-xl text-[#121814]">
                      {match.name}
                    </h2>
                    <div className="text-[13px] text-[#6a716c] mt-1">
                      {match.rank} &bull; {match.svc} &bull; {match.agency}
                    </div>
                    <div className="mt-2.5 inline-flex items-center gap-2 text-[12px] text-[#1B7339] bg-[#1B733912] border border-[#1B733940] px-3 py-1.5 rounded-[2px] font-semibold">
                      Scheduled window: {match.window}
                    </div>
                  </div>
                </div>

                <div className="p-7">
                  <label className="block text-[11px] tracking-[0.1em] text-[#6a716c] font-semibold uppercase mb-2">
                    ASSIGN WORKSTATION
                  </label>
                  <select
                    value={selectedStation}
                    onChange={(e) => setSelectedStation(e.target.value)}
                    className="w-full bg-white border border-[#c9cdca] rounded-[2px] p-3 text-[14px] text-[#121814] cursor-pointer focus:outline-none focus:border-[#1B7339]"
                  >
                    <option value="">Select an available station...</option>
                    {idleStationsList.map((st) => (
                      <option key={st.id} value={st.id}>
                        {st.id} (Idle Workstation)
                      </option>
                    ))}
                  </select>

                  <button
                    onClick={handleGeneratePin}
                    disabled={!selectedStation}
                    className={`w-full mt-5 p-4 rounded-[2px] font-semibold text-[15px] transition-colors ${
                      selectedStation
                        ? "bg-[#1B7339] hover:bg-[#12562b] text-white cursor-pointer"
                        : "bg-[#ffffff1a] text-[#8a908c] border border-[#c9cdca] cursor-not-allowed"
                    }`}
                  >
                    Verify Identity &amp; Generate Access PIN
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ============ PRC-02: LIVE HALL MONITORING ============ */}
        {tab === "hall" && (
          <div className="p-8 lg:p-10">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <div className="text-[11px] tracking-[0.16em] text-[#1B7339] font-semibold font-heading uppercase">
                  PRC-02 &middot; LIVE HALL MONITORING
                </div>
                <h1 className="font-heading font-bold text-3xl text-[#121814] mt-2 tracking-[-0.01em]">
                  Ikeja Testing Hall
                </h1>
              </div>

              <div className="flex items-center gap-2 text-[11.5px] font-semibold text-[#1B7339] border border-[#1B733955] bg-[#1B733912] px-3.5 py-2 rounded-[2px] font-heading">
                <span className="w-1.5 h-1.5 rounded-full bg-[#1B7339] animate-pulse" />
                LIVE &middot; center:LAG-04:stations
              </div>
            </div>

            {/* Hall Summary Stats */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-[1px] bg-[#e2e5e3] border border-[#e2e5e3] rounded-[3px] overflow-hidden mt-6">
              <div className="bg-white p-4.5">
                <div className="font-heading font-bold text-3xl text-[#121814]">
                  {stations.length}
                </div>
                <div className="text-[12px] text-[#6a716c] mt-1">Total Stations</div>
              </div>
              <div className="bg-white p-4.5">
                <div className="font-heading font-bold text-3xl text-[#1B7339]">
                  {activeCount}
                </div>
                <div className="text-[12px] text-[#6a716c] mt-1">Active Sessions</div>
              </div>
              <div className="bg-white p-4.5">
                <div className="font-heading font-bold text-3xl text-[#2f6db8]">
                  {syncingCount}
                </div>
                <div className="text-[12px] text-[#6a716c] mt-1">Syncing Sessions</div>
              </div>
              <div className="bg-white p-4.5">
                <div className="font-heading font-bold text-3xl text-[#8f2c22]">
                  {offlineIdleCount}
                </div>
                <div className="text-[12px] text-[#6a716c] mt-1">Offline / Idle</div>
              </div>
            </div>

            {/* 12 Stations Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3.5 mt-6">
              {stations.map((st) => {
                const style = getStatusStyle(st.status);
                const isOffline = st.status === "Offline / Disconnected";
                const isMenuOpen = menuOpenId === st.id;

                return (
                  <div
                    key={st.id}
                    className={`rounded-[4px] p-4 border relative transition-all ${
                      isOffline ? "animate-pulse" : ""
                    }`}
                    style={{ backgroundColor: style.cardBg, borderColor: style.cardBorder }}
                  >
                    <div className="flex justify-between items-start">
                      <span className="font-heading font-bold text-[15px] text-[#121814]">
                        {st.id}
                      </span>
                      <button
                        onClick={() => setMenuOpenId(isMenuOpen ? null : st.id)}
                        className="text-[#8a908c] hover:text-[#121814] font-bold text-base px-1.5 py-0.5 cursor-pointer bg-transparent border-none"
                      >
                        &#8942;
                      </button>
                    </div>

                    <div className="text-[12.5px] text-[#4a514c] mt-2 min-h-[32px] font-medium leading-snug">
                      {st.officer}
                    </div>

                    <div
                      className="inline-flex items-center gap-1.5 mt-2.5 text-[11px] font-semibold tracking-wider uppercase px-2.5 py-1 rounded-[2px]"
                      style={{
                        color: style.pillColor,
                        backgroundColor: style.pillBg,
                        border: `1px solid ${style.pillBorder}`,
                      }}
                    >
                      <span
                        className="w-1.5 h-1.5 rounded-full shrink-0"
                        style={{ backgroundColor: style.pillColor }}
                      />
                      {st.status}
                    </div>

                    {/* Audio Meters for Voice Recording */}
                    {st.status === "Voice Recording" && (
                      <div className="h-5 mt-2.5 flex items-center gap-0.5">
                        {Array.from({ length: 16 }).map((_, idx) => (
                          <span
                            key={idx}
                            className="flex-1 h-full bg-[#1B7339] rounded-[1px] animate-pulse"
                          />
                        ))}
                      </div>
                    )}

                    <div className="flex justify-between items-center mt-3 text-[11px] text-[#8a908c]">
                      <span>{st.elapsed}</span>
                      <span>{st.svc}</span>
                    </div>

                    {/* Station Menu Dropdown */}
                    {isMenuOpen && (
                      <div className="absolute top-10 right-3 bg-[#121814] border border-[#ffffff1a] rounded-[3px] z-20 min-w-[160px] shadow-xl text-white">
                        <button
                          onClick={() => handlePauseStation(st.id)}
                          className="w-full text-left p-2.5 text-[12.5px] hover:bg-white/10 cursor-pointer bg-transparent border-none text-white font-medium"
                        >
                          Pause Session
                        </button>
                        <button
                          onClick={() => handleOpenRecovery(st)}
                          className="w-full text-left p-2.5 text-[12.5px] hover:bg-white/10 cursor-pointer bg-transparent border-t border-[#ffffff14] text-white font-medium"
                        >
                          Reassign Station
                        </button>
                        <button
                          onClick={() => handleResetStation(st.id)}
                          className="w-full text-left p-2.5 text-[12.5px] hover:bg-white/10 cursor-pointer bg-transparent border-t border-[#ffffff14] text-[#e8897f] font-medium"
                        >
                          Reset Station
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            <p className="text-[11.5px] text-[#8a908c] mt-5">
              Operational metadata only &mdash; zero clinical responses or transcripts are rendered on this screen.
            </p>
          </div>
        )}
      </main>

      {/* PIN ISSUANCE MODAL */}
      {pinModalOpen && match && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="bg-white rounded-[6px] max-w-md w-full p-8 text-center shadow-2xl animate-rise">
            <div className="font-heading font-bold text-[12px] tracking-[0.12em] text-[#1B7339] uppercase">
              SESSION AUTHORIZED
            </div>
            <div className="text-[14px] text-[#4a514c] mt-2 font-medium">
              {match.name} &rarr; {issuedStation}
            </div>

            <div className="font-heading font-bold text-5xl tracking-widest text-[#121814] my-6">
              {issuedPin}
            </div>

            <div className="text-[12px] text-[#8a908c]">
              Expires in 30:00 &middot; assessment_sessions record created
            </div>

            <div className="flex gap-3 mt-7">
              <button
                onClick={() => alert(`Receipt printed for candidate PIN ${issuedPin}`)}
                className="flex-1 bg-transparent border border-[#c9cdca] text-[#121814] rounded-[2px] p-3 font-semibold text-[14px] hover:border-[#121814] cursor-pointer"
              >
                Print Receipt
              </button>
              <button
                onClick={handleLaunchOfficerStation}
                className="flex-1 bg-[#1B7339] hover:bg-[#12562b] text-white rounded-[2px] p-3 font-semibold text-[14px] cursor-pointer"
              >
                Launch Station &rarr;
              </button>
            </div>
          </div>
        </div>
      )}

      {/* PRC-03 INCIDENT & SESSION RECOVERY MODAL */}
      {recoveryOpen && recoveryStation && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="bg-white rounded-[6px] max-w-md w-full p-7 text-[#121814] shadow-2xl animate-rise">
            <div className="text-[11px] tracking-[0.16em] text-[#b8791f] font-semibold font-heading uppercase">
              PRC-03 &middot; INCIDENT &amp; SESSION RECOVERY
            </div>
            <h2 className="font-heading font-bold text-xl text-[#121814] mt-1.5">
              Recover interrupted session
            </h2>

            <div className="bg-[#f8f9fa] border border-[#e2e5e3] rounded-[3px] p-4 mt-4 space-y-2 text-[13px]">
              <div className="flex justify-between">
                <span className="text-[#6a716c]">Officer</span>
                <strong className="text-[#121814]">{recoveryStation.officer}</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-[#6a716c]">Original Station</span>
                <strong className="text-[#121814]">{recoveryStation.id}</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-[#6a716c]">Last Saved Step</span>
                <strong className="text-[#121814]">Topic 3 &middot; Voice Recording</strong>
              </div>
            </div>

            <div className="mt-5">
              <label className="block text-[11px] tracking-[0.1em] text-[#6a716c] font-semibold uppercase mb-1.5">
                TARGET WORKSTATION
              </label>
              <select
                value={recoveryTarget}
                onChange={(e) => setRecoveryTarget(e.target.value)}
                className="w-full bg-white border border-[#c9cdca] rounded-[2px] p-3 text-[14px] text-[#121814] cursor-pointer focus:outline-none focus:border-[#1B7339]"
              >
                <option value="">Select target station...</option>
                {idleStationsList.map((st) => (
                  <option key={st.id} value={st.id}>
                    {st.id} (Idle Workstation)
                  </option>
                ))}
              </select>
            </div>

            <div className="mt-4 space-y-2.5">
              <label className="flex items-center gap-2.5 text-[13.5px] cursor-pointer text-[#121814]">
                <input
                  type="radio"
                  name="recOpt"
                  checked={recoveryOption === "A"}
                  onChange={() => setRecoveryOption("A")}
                  className="accent-[#1B7339] w-4 h-4 cursor-pointer"
                />
                <span>Resume from last saved cloud checkpoint</span>
              </label>
              <label className="flex items-center gap-2.5 text-[13.5px] cursor-pointer text-[#121814]">
                <input
                  type="radio"
                  name="recOpt"
                  checked={recoveryOption === "B"}
                  onChange={() => setRecoveryOption("B")}
                  className="accent-[#1B7339] w-4 h-4 cursor-pointer"
                />
                <span>Transfer local station storage payload to new station</span>
              </label>
            </div>

            <div className="flex gap-3 mt-6">
              <button
                onClick={handleAuthorizeTransfer}
                disabled={!recoveryTarget}
                className={`flex-1 p-3.5 rounded-[2px] font-semibold text-[14px] transition-colors ${
                  recoveryTarget
                    ? "bg-[#1B7339] hover:bg-[#12562b] text-white cursor-pointer"
                    : "bg-[#ffffff1a] text-[#8a908c] border border-[#c9cdca] cursor-not-allowed"
                }`}
              >
                Authorize Session Transfer
              </button>
              <button
                onClick={() => setRecoveryOpen(false)}
                className="bg-transparent border border-[#c9cdca] text-[#121814] px-5 py-3.5 rounded-[2px] font-semibold text-[14px] cursor-pointer"
              >
                Cancel
              </button>
            </div>

            <p className="text-[11px] text-[#9aa19c] mt-3 text-center">
              Writes to audit_logs &mdash; action: SESSION_TRANSFER, actor: CENTER_PROCTOR
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
