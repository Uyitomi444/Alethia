"use client";

import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import React, { useCallback, useEffect, useState } from "react";

type NavTab = "checkin" | "hall";

type HallStationStatus = "Idle" | "PIN Entry" | "In Questionnaire";

interface HallStation {
  id: string;
  label: string;
  registered: boolean;
  status: HallStationStatus;
  sessionId: string | null;
  officer: string | null;
  svc: string | null;
  since: string | null;
}

interface Candidate {
  id: string;
  name: string;
  rank: string;
  badge: string;
  unit: string;
  agency: string | null;
  status: "scheduled" | "in_progress";
}

interface Me {
  fullName: string;
  centerName: string | null;
}

const CANDIDATE_STATUS_LABEL: Record<Candidate["status"], string> = {
  scheduled: "Scheduled",
  in_progress: "In progress",
};

function elapsedSince(iso: string | null): string {
  if (!iso) return "—";
  const secs = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
  return `${String(Math.floor(secs / 60)).padStart(2, "0")}:${String(secs % 60).padStart(2, "0")}`;
}

async function fetchJson(url: string, init?: RequestInit) {
  const res = await fetch(url, init);
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.success) throw new Error(data.error || `Request failed (${res.status})`);
  return data;
}

export default function ProctorPortalPage() {
  const router = useRouter();
  const [tab, setTab] = useState<NavTab>("checkin");

  // Server data
  const [me, setMe] = useState<Me | null>(null);
  const [stations, setStations] = useState<HallStation[]>([]);
  const [officers, setOfficers] = useState<Candidate[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [actionError, setActionError] = useState("");

  const loadCenter = useCallback(async () => {
    try {
      const d = await fetchJson("/api/proctor/stations");
      setStations(d.stations);
      setOfficers(d.candidates);
      setLoadError("");
    } catch (err) {
      setLoadError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchJson("/api/auth/me")
      .then((d) => setMe(d.user))
      .catch((err) => setLoadError((err as Error).message));
    const first = setTimeout(loadCenter, 0);
    const interval = setInterval(loadCenter, 10000);
    return () => {
      clearTimeout(first);
      clearInterval(interval);
    };
  }, [loadCenter]);

  // Check-In State
  const [search, setSearch] = useState("");
  const [searchError, setSearchError] = useState("");
  const [match, setMatch] = useState<Candidate | null>(null);
  const [selectedStation, setSelectedStation] = useState("");
  const [issuing, setIssuing] = useState(false);

  // PIN Modal State
  const [pinModalOpen, setPinModalOpen] = useState(false);
  const [issuedPin, setIssuedPin] = useState("");
  const [issuedStation, setIssuedStation] = useState("");
  const [issuedFor, setIssuedFor] = useState("");

  // Menu Open State in Hall
  const [menuOpenId, setMenuOpenId] = useState<string | null>(null);

  // Recovery Modal State
  const [recoveryOpen, setRecoveryOpen] = useState(false);
  const [recoveryStation, setRecoveryStation] = useState<HallStation | null>(null);
  const [recoveryTarget, setRecoveryTarget] = useState("");

  // Workstation Registration State
  const [registerModalOpen, setRegisterModalOpen] = useState(false);
  const [selectedWorkstationId, setSelectedWorkstationId] = useState("");
  const [registerLoading, setRegisterLoading] = useState(false);
  const [registerSuccessMsg, setRegisterSuccessMsg] = useState("");
  const [registerErrorMsg, setRegisterErrorMsg] = useState("");
  const [registeredBanner, setRegisteredBanner] = useState("");
  const centerWorkstations = stations;

  const handleRegisterPC = async () => {
    if (!selectedWorkstationId) return;
    setRegisterLoading(true);
    setRegisterErrorMsg("");
    setRegisterSuccessMsg("");
    try {
      const data = await fetchJson("/api/proctor/register-workstation", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ workstationId: selectedWorkstationId }),
      });
      const msg = `This PC is now registered as ${data.workstation.label}.`;
      setRegisterSuccessMsg(msg);
      setRegisteredBanner(msg);
      loadCenter();
    } catch (err) {
      setRegisterErrorMsg((err as Error).message || "Failed to register this PC.");
    } finally {
      setRegisterLoading(false);
    }
  };

  const idleStationsList = stations.filter((s) => s.status === "Idle");
  const stationLabel = (id: string) => stations.find((s) => s.id === id)?.label ?? id;

  const handleSearch = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const q = search.trim().toLowerCase();
    if (!q) {
      setSearchError("Enter a badge/service number or name to search.");
      setMatch(null);
      return;
    }
    setSearchError("");
    const found = officers.find(
      (c) => c.badge.toLowerCase().includes(q) || c.name.toLowerCase().includes(q)
    );
    if (found) {
      setMatch(found);
    } else {
      setSearchError("No scheduled officer found with that service number or name.");
      setMatch(null);
    }
  };

  const issuePin = async (officer: Candidate | { id: string; name: string }, workstationId: string) => {
    setIssuing(true);
    setActionError("");
    try {
      const d = await fetchJson("/api/proctor/stations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ officerId: officer.id, workstationId }),
      });
      setIssuedPin(d.pin);
      setIssuedStation(stationLabel(workstationId));
      setIssuedFor(officer.name);
      setPinModalOpen(true);
      await loadCenter();
      return true;
    } catch (err) {
      setActionError((err as Error).message);
      return false;
    } finally {
      setIssuing(false);
    }
  };

  const handleGeneratePin = async () => {
    if (!match || !selectedStation) return;
    if (await issuePin(match, selectedStation)) {
      setMatch(null);
      setSelectedStation("");
      setSearch("");
    }
  };

  const handleLaunchOfficerStation = () => {
    setPinModalOpen(false);
    router.push("/officer-station");
  };

  const resetStation = async (id: string) => {
    setActionError("");
    try {
      await fetchJson("/api/proctor/stations", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ workstationId: id }),
      });
      await loadCenter();
      return true;
    } catch (err) {
      setActionError((err as Error).message);
      return false;
    }
  };

  const handleResetStation = (id: string) => {
    setMenuOpenId(null);
    resetStation(id);
  };

  const handleOpenRecovery = (st: HallStation) => {
    setRecoveryStation(st);
    setMenuOpenId(null);
    setRecoveryOpen(true);
  };

  const handleAuthorizeTransfer = async () => {
    if (!recoveryStation || !recoveryTarget) return;
    const officerSvc = recoveryStation.svc;
    const officer = officers.find((o) => o.badge === officerSvc);
    if (!officer) {
      setActionError("No officer is assigned to this station.");
      return;
    }
    if (await resetStation(recoveryStation.id)) {
      await issuePin(officer, recoveryTarget);
    }
    setRecoveryOpen(false);
    setRecoveryTarget("");
  };

  const activeCount = stations.filter((s) => s.status !== "Idle").length;
  const offlineIdleCount = stations.filter((s) => s.status === "Idle").length;

  const getStatusStyle = (status: string) => {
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
          cardBorder: "#e2e5e3",
        };
      case "Completed":
        return {
          pillColor: "#5fd18a",
          pillBg: "#1B733922",
          pillBorder: "#1B7339",
          cardBg: "#ffffff",
          cardBorder: "#e2e5e3",
        };
      case "Offline / Disconnected":
        return {
          pillColor: "#8f2c22",
          pillBg: "#8f2c2214",
          pillBorder: "#8f2c2240",
          cardBg: "#fff8f8",
          cardBorder: "#f0d5d3",
        };
      default:
        return {
          pillColor: "#8a908c",
          pillBg: "#8a908c14",
          pillBorder: "#8a908c33",
          cardBg: "#ffffff",
          cardBorder: "#e2e5e3",
        };
    }
  };

  return (
    <div className="min-h-screen bg-[#F8F9FA] text-[#121814] flex flex-col font-sans">
      {/* Top Navigation */}
      <header className="border-b border-[#e2e5e3] bg-white sticky top-0 z-40">
        <div className="max-w-[1320px] mx-auto px-4 sm:px-6 py-3.5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Link href="/" className="flex items-center gap-2.5">
              <Image
                src="/ALETHIA.png"
                alt="Alethia"
                width={32}
                height={32}
                className="h-8 w-auto object-contain rounded-[2px]"
              />
              <div>
                <span className="font-heading font-bold text-[17px] tracking-[0.12em] text-[#121814]">
                  ALETHIA
                </span>
                <span className="text-[10px] tracking-[0.08em] text-[#1B7339] uppercase ml-2 border border-[#1B733940] bg-[#1B733912] px-1.5 py-0.5 rounded-[2px] font-semibold">
                  CBT Proctor
                </span>
              </div>
            </Link>
          </div>

          <div className="flex items-center gap-4">
            <button
              onClick={() => {
                if (!selectedWorkstationId && stations[0]) setSelectedWorkstationId(stations[0].id);
                setRegisterSuccessMsg("");
                setRegisterErrorMsg("");
                setRegisterModalOpen(true);
              }}
              className="text-[12px] font-semibold text-white bg-[#1B7339] hover:bg-[#12562b] px-3.5 py-1.5 rounded-[2px] transition-colors cursor-pointer flex items-center gap-1.5"
            >
              <span>💻</span> Register this PC as a workstation
            </button>
            <div className="hidden sm:block text-right">
              <div className="text-[13px] font-semibold text-[#121814]">{me?.centerName ?? "—"}</div>
              <div className="text-[10.5px] text-[#6a716c]">Proctor: {me?.fullName ?? "—"}</div>
            </div>
            <button
              onClick={async () => {
                await fetch("/api/auth/logout", { method: "POST" }).catch(() => {});
                router.push("/auth");
              }}
              className="text-[12px] font-medium text-[#6a716c] hover:text-[#121814] px-3 py-1.5 border border-[#c9cdca] rounded-[2px] hover:border-[#121814] transition-colors cursor-pointer bg-transparent"
            >
              Sign Out
            </button>
          </div>
        </div>
      </header>

      {/* Screen Tabs */}
      <div className="border-b border-[#e2e5e3] bg-white">
        <div className="max-w-[1320px] mx-auto px-4 sm:px-6 flex gap-6">
          <button
            onClick={() => setTab("checkin")}
            className={`py-3.5 text-[14px] font-semibold border-b-2 transition-colors cursor-pointer flex items-center gap-2 ${
              tab === "checkin"
                ? "border-[#1B7339] text-[#1B7339]"
                : "border-transparent text-[#6a716c] hover:text-[#121814]"
            }`}
          >
            <span>Center Check-In</span>
          </button>
          <button
            onClick={() => setTab("hall")}
            className={`py-3.5 text-[14px] font-semibold border-b-2 transition-colors cursor-pointer flex items-center gap-2 ${
              tab === "hall"
                ? "border-[#1B7339] text-[#1B7339]"
                : "border-transparent text-[#6a716c] hover:text-[#121814]"
            }`}
          >
            <span>Live Hall Monitor</span>
            <span className="text-[11px] bg-[#1B733914] text-[#1B7339] px-2 py-0.5 rounded-full font-bold">
              {activeCount} Active
            </span>
          </button>
        </div>
      </div>

      {/* Main Content */}
      <main className="flex-1 max-w-[1320px] w-full mx-auto">
        {(loadError || actionError) && (
          <div role="alert" className="mx-6 sm:mx-10 mt-6 p-3 border border-[#b83a2f40] bg-[#b83a2f14] text-[#8f2c22] text-[13px] rounded-[2px] flex items-center justify-between gap-3">
            <span>{loadError ? `Could not load center data: ${loadError}` : actionError}</span>
            {loadError && (
              <button onClick={loadCenter} className="text-[12px] font-semibold underline cursor-pointer bg-transparent border-none">
                Retry
              </button>
            )}
          </div>
        )}
        {registeredBanner && (
          <div role="status" className="mx-6 sm:mx-10 mt-6 p-3 border border-[#1B733940] bg-[#1B733914] text-[#1B7339] text-[13px] font-semibold rounded-[2px] flex items-center justify-between gap-3">
            <span>✓ {registeredBanner}</span>
            <button onClick={() => setRegisteredBanner("")} className="text-[12px] underline cursor-pointer bg-transparent border-none text-[#1B7339]">
              Dismiss
            </button>
          </div>
        )}
        {loading && !loadError && (
          <div className="mx-6 sm:mx-10 mt-6 text-[13px] text-[#6a716c]">Loading center data…</div>
        )}
        {/* ======================================================== */}
        {/* TAB 1: CENTER CHECK-IN                                   */}
        {/* ======================================================== */}
        {tab === "checkin" && (
          <div className="p-6 sm:p-10 max-w-2xl mx-auto">
            <div className="text-[11px] tracking-[0.16em] text-[#1B7339] font-semibold font-heading uppercase">
              PRC-01 &middot; CANDIDATE INTAKE
            </div>
            <h1 className="font-heading font-bold text-3xl text-[#121814] mt-2">
              Center Check-In
            </h1>
            <p className="text-[13.5px] text-[#6a716c] mt-1.5 leading-relaxed">
              Search the scheduled cohort by service number or name to assign an available workstation.
            </p>

            <form onSubmit={handleSearch} className="flex gap-2.5 mt-6">
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Enter Service/Badge Number — e.g. NPF/AR/301294"
                className="flex-1 bg-white border border-[#c9cdca] rounded-[2px] px-4 py-3 text-[14px] focus:outline-none focus:border-[#1B7339] text-[#121814]"
              />
              <button
                type="submit"
                className="bg-[#121814] hover:bg-black text-white px-6 py-3 rounded-[2px] font-semibold text-[14px] transition-colors cursor-pointer"
              >
                Search Roster
              </button>
            </form>

            {searchError && (
              <div className="mt-3 text-[13px] text-[#8f2c22] font-medium">{searchError}</div>
            )}

            {/* Quick-Pick Scheduled Roster */}
            {!match && (
              <div className="mt-8 pt-6 border-t border-[#e2e5e3]">
                <div className="text-[11px] font-semibold text-[#6a716c] uppercase tracking-wider mb-3">
                  Scheduled Candidates in Cohort (Click to Check In):
                </div>
                <div className="space-y-2">
                  {!loading && !loadError && officers.length === 0 && (
                    <div className="text-[12.5px] text-[#8a908c] italic">No scheduled candidates for this center.</div>
                  )}
                  {officers.map((off) => (
                      <div
                        key={off.id}
                        onClick={() => {
                          setMatch(off);
                          setSearch(off.badge);
                        }}
                        className="p-3 bg-white border border-[#e2e5e3] hover:border-[#1B7339] rounded-[2px] flex items-center justify-between cursor-pointer transition-colors"
                      >
                        <div>
                          <div className="text-[13.5px] font-semibold text-[#121814]">{off.name}</div>
                          <div className="text-[11px] text-[#6a716c]">{off.rank} &bull; {off.badge} &bull; {off.unit}</div>
                        </div>
                        <span className={`text-[11.5px] px-2 py-0.5 rounded font-semibold ${
                          off.status === "in_progress" ? "bg-[#b8791f1f] text-[#b8791f]" : "bg-[#1B733912] text-[#1B7339]"
                        }`}>
                          {CANDIDATE_STATUS_LABEL[off.status]}
                        </span>
                      </div>
                    ))}
                </div>
              </div>
            )}

            {/* Candidate Match Card */}
            {match && (
              <div className="bg-white border border-[#e2e5e3] rounded-[4px] mt-6 overflow-hidden shadow-sm">
                <div className="flex gap-5 p-6 border-b border-[#e2e5e3] items-start">
                  <div className="w-16 h-16 shrink-0 rounded-[2px] bg-[#f1f3f2] border border-[#e2e5e3] flex items-center justify-center text-[10px] text-[#6a716c] font-heading font-bold">
                    PHOTO
                  </div>
                  <div className="flex-1">
                    <h2 className="font-heading font-bold text-xl text-[#121814]">
                      {match.name}
                    </h2>
                    <div className="text-[13px] text-[#6a716c] mt-1">
                      {match.rank} &bull; {match.badge}{match.agency ? <> &bull; {match.agency}</> : null}
                    </div>
                    <div className="text-[12px] text-[#6a716c] mt-0.5">
                      Unit: {match.unit}
                    </div>
                    <div className="mt-2.5 inline-flex items-center gap-2 text-[11.5px] text-[#1B7339] bg-[#1B733912] border border-[#1B733940] px-3 py-1 rounded-[2px] font-semibold">
                      Current Status: {CANDIDATE_STATUS_LABEL[match.status]}
                    </div>
                  </div>
                </div>

                <div className="p-6">
                  <label className="block text-[11px] tracking-[0.1em] text-[#6a716c] font-semibold uppercase mb-2">
                    ASSIGN WORKSTATION
                  </label>
                  <select
                    value={selectedStation}
                    onChange={(e) => setSelectedStation(e.target.value)}
                    className="w-full bg-white border border-[#c9cdca] rounded-[2px] p-3 text-[14px] text-[#121814] cursor-pointer focus:outline-none focus:border-[#1B7339]"
                  >
                    <option value="">Select an available workstation...</option>
                    {idleStationsList.map((st) => (
                      <option key={st.id} value={st.id}>
                        {st.label} (Idle Workstation)
                      </option>
                    ))}
                  </select>

                  <button
                    onClick={handleGeneratePin}
                    disabled={!selectedStation || issuing}
                    className={`w-full mt-5 p-3.5 rounded-[2px] font-semibold text-[14.5px] transition-colors ${
                      selectedStation
                        ? "bg-[#1B7339] hover:bg-[#12562b] text-white cursor-pointer"
                        : "bg-[#f1f3f2] text-[#8a908c] border border-[#c9cdca] cursor-not-allowed"
                    }`}
                  >
                    {issuing ? "Generating PIN…" : <>Verify Identity &amp; Generate Access PIN</>}
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ======================================================== */}
        {/* TAB 2: LIVE HALL MONITORING                              */}
        {/* ======================================================== */}
        {tab === "hall" && (
          <div className="p-6 sm:p-10">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <div className="text-[11px] tracking-[0.16em] text-[#1B7339] font-semibold font-heading uppercase">
                  PRC-02 &middot; LIVE HALL MONITORING
                </div>
                <h1 className="font-heading font-bold text-3xl text-[#121814] mt-2 tracking-[-0.01em]">
                  {me?.centerName ?? "Testing Hall"}
                </h1>
              </div>

              <div className="flex items-center gap-2 text-[11.5px] font-semibold text-[#1B7339] border border-[#1B733955] bg-[#1B733912] px-3.5 py-2 rounded-[2px] font-heading">
                <span className="w-1.5 h-1.5 rounded-full bg-[#1B7339] animate-pulse" />
                LIVE &middot; refreshes every 10s
              </div>
            </div>

            {/* Hall Summary Stats (WITHOUT Syncing - 3 cards) */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-[1px] bg-[#e2e5e3] border border-[#e2e5e3] rounded-[3px] overflow-hidden mt-6">
              <div className="bg-white p-5">
                <div className="font-heading font-bold text-3xl text-[#121814]">
                  {stations.length}
                </div>
                <div className="text-[12px] text-[#6a716c] mt-1 uppercase font-semibold">Total Workstations</div>
              </div>
              <div className="bg-white p-5">
                <div className="font-heading font-bold text-3xl text-[#1B7339]">
                  {activeCount}
                </div>
                <div className="text-[12px] text-[#6a716c] mt-1 uppercase font-semibold">Active Sessions</div>
              </div>
              <div className="bg-white p-5">
                <div className="font-heading font-bold text-3xl text-[#6a716c]">
                  {offlineIdleCount}
                </div>
                <div className="text-[12px] text-[#6a716c] mt-1 uppercase font-semibold">Offline / Idle</div>
              </div>
            </div>

            {/* 12 Stations Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3.5 mt-6">
              {stations.map((st) => {
                const style = getStatusStyle(st.status);
                const isOffline = false;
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
                        {st.label}
                        {!st.registered && (
                          <span className="ml-2 text-[10px] font-semibold text-[#b8791f]">UNREGISTERED</span>
                        )}
                      </span>
                      <button
                        onClick={() => setMenuOpenId(isMenuOpen ? null : st.id)}
                        className="text-[#8a908c] hover:text-[#121814] font-bold text-base px-1.5 py-0.5 cursor-pointer bg-transparent border-none"
                      >
                        &#8942;
                      </button>
                    </div>

                    <div className="mt-3">
                      <div className="text-[13px] font-semibold text-[#121814] truncate">
                        {st.officer ?? "— unassigned —"}
                      </div>
                      <div className="text-[11px] font-mono text-[#6a716c] mt-0.5">
                        {st.svc ?? "—"}
                      </div>
                    </div>

                    <div className="mt-3.5 pt-3 border-t border-[#e2e5e3] flex items-center justify-between">
                      <span
                        className="px-2 py-0.5 rounded-[2px] text-[10.5px] font-semibold"
                        style={{
                          backgroundColor: style.pillBg,
                          color: style.pillColor,
                          border: `1px solid ${style.pillBorder}`,
                        }}
                      >
                        {st.status}
                      </span>
                      <span className="text-[11px] font-mono text-[#6a716c]">
                        {elapsedSince(st.since)}
                      </span>
                    </div>

                    {/* Quick Menu */}
                    {isMenuOpen && (
                      <div className="absolute top-10 right-3 bg-white border border-[#c9cdca] rounded-[3px] shadow-lg z-20 py-1 w-36 text-left">
                        <button
                          onClick={() => handleOpenRecovery(st)}
                          className="w-full text-left px-3 py-1.5 text-[12px] hover:bg-[#f1f3f2] cursor-pointer bg-transparent border-none text-[#121814]"
                        >
                          Reassign Station
                        </button>
                        <button
                          onClick={() => handleResetStation(st.id)}
                          className="w-full text-left px-3 py-1.5 text-[12px] hover:bg-[#f1f3f2] cursor-pointer bg-transparent border-none text-[#8f2c22] font-medium"
                        >
                          Reset to Idle
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </main>

      {/* PIN ISSUANCE MODAL */}
      {pinModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="bg-white rounded-[6px] max-w-md w-full p-8 text-center shadow-2xl">
            <div className="font-heading font-bold text-[12px] tracking-[0.12em] text-[#1B7339] uppercase">
              SESSION AUTHORIZED
            </div>
            <div className="text-[14px] text-[#4a514c] mt-2 font-medium">
              {issuedFor} → {issuedStation}
            </div>

            <div className="font-heading font-bold text-5xl tracking-widest text-[#121814] my-6">
              {issuedPin}
            </div>

            {/* Note: "assessment_sessions record created" has been cleanly removed */}
            <div className="text-[12px] text-[#6a716c]">
              Expires in 30:00 &middot; Hand candidate PIN slip
            </div>

            <div className="flex gap-3 mt-7">
              <button
                onClick={() => window.print()}
                className="flex-1 bg-transparent border border-[#c9cdca] text-[#121814] rounded-[2px] p-3 font-semibold text-[14px] hover:border-[#121814] cursor-pointer"
              >
                Print Receipt
              </button>
              <button
                onClick={handleLaunchOfficerStation}
                className="flex-1 bg-[#1B7339] hover:bg-[#12562b] text-white rounded-[2px] p-3 font-semibold text-[14px] cursor-pointer"
              >
                Launch Station →
              </button>
            </div>
          </div>
        </div>
      )}

      {/* RECOVERY MODAL */}
      {recoveryOpen && recoveryStation && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="bg-white rounded-[6px] max-w-md w-full p-7 text-[#121814] shadow-2xl">
            <div className="text-[11px] tracking-[0.16em] text-[#b8791f] font-semibold font-heading uppercase">
              SESSION RECOVERY
            </div>
            <h2 className="font-heading font-bold text-xl text-[#121814] mt-1.5">
              Recover Station {recoveryStation.label}
            </h2>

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
                    {st.label} (Idle Workstation)
                  </option>
                ))}
              </select>
            </div>

            <div className="flex gap-3 mt-6">
              <button
                onClick={handleAuthorizeTransfer}
                disabled={!recoveryTarget}
                className={`flex-1 p-3 rounded-[2px] font-semibold text-[14px] transition-colors ${
                  recoveryTarget
                    ? "bg-[#1B7339] hover:bg-[#12562b] text-white cursor-pointer"
                    : "bg-[#f1f3f2] text-[#8a908c] border border-[#c9cdca] cursor-not-allowed"
                }`}
              >
                Authorize Transfer
              </button>
              <button
                onClick={() => setRecoveryOpen(false)}
                className="bg-transparent border border-[#c9cdca] text-[#121814] px-5 py-3 rounded-[2px] font-semibold text-[14px] cursor-pointer"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* REGISTER WORKSTATION MODAL */}
      {registerModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="bg-white rounded-[6px] max-w-md w-full p-6 text-left shadow-2xl">
            <div className="font-heading font-bold text-[16px] text-[#121814]">
              Register this PC as a Workstation
            </div>
            <p className="text-[12.5px] text-[#6a716c] mt-1.5 leading-relaxed">
              This action must be performed on the physical computer that candidates will use. It securely registers this browser with a 180-day hardware workstation token.
            </p>

            {registerSuccessMsg ? (
              <div className="mt-4">
                <div role="status" className="p-4 bg-[#1B733914] border border-[#1B733940] rounded-[2px] text-[#1B7339] text-[14px] font-semibold text-center">
                  ✓ {registerSuccessMsg}
                </div>
                <button
                  onClick={() => {
                    setRegisterModalOpen(false);
                    setRegisterSuccessMsg("");
                  }}
                  className="w-full mt-4 bg-[#1B7339] hover:bg-[#12562b] text-white p-3 rounded-[2px] font-semibold text-[14px] cursor-pointer"
                >
                  Done
                </button>
              </div>
            ) : (
              <div className="mt-5 space-y-4">
                {registerErrorMsg && (
                  <div className="p-3 bg-[#b83a2f14] border border-[#b83a2f40] rounded-[2px] text-[#b83a2f] text-[12.5px]">
                    {registerErrorMsg}
                  </div>
                )}

                <div>
                  <label className="text-[11px] font-bold uppercase tracking-wider text-[#6a716c] block mb-1.5">
                    Select Center Workstation
                  </label>
                  {centerWorkstations.length === 0 ? (
                    <div className="text-[12.5px] text-[#8a908c] italic p-2 border border-[#c9cdca] rounded-[2px]">
                      {loadError ? "Could not load workstations." : "No workstations found for this center."}
                    </div>
                  ) : (
                    <select
                      value={selectedWorkstationId}
                      onChange={(e) => setSelectedWorkstationId(e.target.value)}
                      className="w-full border border-[#c9cdca] rounded-[2px] p-2.5 text-[14px] font-medium text-[#121814] bg-white focus:outline-none focus:border-[#1B7339]"
                    >
                      {centerWorkstations.map((ws) => (
                        <option key={ws.id} value={ws.id}>
                          {ws.label}
                        </option>
                      ))}
                    </select>
                  )}
                </div>

                <div className="flex gap-3 pt-2">
                  <button
                    onClick={handleRegisterPC}
                    disabled={registerLoading || !selectedWorkstationId}
                    className="flex-1 bg-[#1B7339] hover:bg-[#12562b] text-white p-3 rounded-[2px] font-semibold text-[14px] transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {registerLoading ? "Registering..." : "Confirm & Register PC"}
                  </button>
                  <button
                    onClick={() => setRegisterModalOpen(false)}
                    className="bg-transparent border border-[#c9cdca] text-[#121814] px-4 py-3 rounded-[2px] font-semibold text-[14px] cursor-pointer hover:border-[#121814]"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
