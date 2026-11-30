"use client";

import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import React, { useCallback, useState, useEffect } from "react";
import { formatDate, formatDateTimeWAT, watLocalInput } from "@/lib/assessment";

type OfficerStatus = "Scheduled" | "In progress" | "Awaiting review" | "Certified fit" | "Referred";

interface OfficerRecord {
  id: string;
  name: string;
  rank: string;
  badge: string;
  unit: string;
  status: OfficerStatus;
  assignedCenter: string | null;
  assignedDate: string | null;
  determination: "FIT" | "REFERRED" | null;
  limitations: string | null;
  reviewedBy: string | null;
  issueDate: string | null;
  expiresDate: string | null;
  certNumber: string | null;
}

interface Center {
  id: string;
  name: string;
  state: string;
}

async function fetchJson(url: string, init?: RequestInit) {
  const res = await fetch(url, init);
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.success) throw new Error(data.error || `Request failed (${res.status})`);
  return data;
}

const EMPTY_OFFICER = { name: "", rank: "Inspector", badge: "", unit: "", centerId: "" };

type AgencyScreen = "officers" | "results";

const STATUS_CONFIG: Record<OfficerStatus, { bg: string; text: string; dot: string }> = {
  "Scheduled": { bg: "#ffffff0a", text: "#9ca3af", dot: "#9ca3af" },
  "In progress": { bg: "#b8791f1f", text: "#fbbf24", dot: "#f59e0b" },
  "Awaiting review": { bg: "#8b5cf61f", text: "#c084fc", dot: "#a855f7" },
  "Certified fit": { bg: "#1B73391f", text: "#5fd18a", dot: "#10b981" },
  "Referred": { bg: "#b83a2f1f", text: "#f87171", dot: "#ef4444" },
};

export default function AgencyPortalPage() {
  const router = useRouter();
  const [screen, setScreen] = useState<AgencyScreen>("officers");

  const [officers, setOfficers] = useState<OfficerRecord[]>([]);
  const [centers, setCenters] = useState<Center[]>([]);
  const [me, setMe] = useState<{ fullName: string; agencyName: string | null } | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);

  const loadRoster = useCallback(async () => {
    try {
      const d = await fetchJson("/api/agency/roster");
      setOfficers(d.officers);
      setCenters(d.centers);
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
    const first = setTimeout(loadRoster, 0);
    return () => clearTimeout(first);
  }, [loadRoster]);

  const createOfficer = (o: { name: string; rank: string; badge: string; unit: string; centerId?: string }) =>
    fetchJson("/api/agency/roster", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(o),
    });

  // Search & Filters
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [nowTimestamp] = useState(() => Date.now());

  // Add Officer Modal
  const [showAddModal, setShowAddModal] = useState(false);
  const [newOfficer, setNewOfficer] = useState(EMPTY_OFFICER);

  // CSV Upload Modal
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [uploadFileName, setUploadFileName] = useState("");
  const [uploadSuccess, setUploadSuccess] = useState(false);

  // Schedule Reassessment Modal State
  const [reassessFor, setReassessFor] = useState<OfficerRecord | null>(null);
  const [reassessCenter, setReassessCenter] = useState("");
  const [reassessDate, setReassessDate] = useState("");
  const [reassessSaving, setReassessSaving] = useState(false);
  const [reassessError, setReassessError] = useState("");
  const [notice, setNotice] = useState("");

  const openReassess = (off: OfficerRecord) => {
    const tomorrow9 = new Date(nowTimestamp + 24 * 3600 * 1000);
    const d = watLocalInput(tomorrow9).slice(0, 10);
    setReassessFor(off);
    setReassessCenter(centers.find((c) => c.name === off.assignedCenter)?.id ?? "");
    setReassessDate(`${d}T09:00`);
    setReassessError("");
  };

  const handleScheduleReassessment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reassessFor) return;
    setReassessSaving(true);
    setReassessError("");
    try {
      await fetchJson("/api/agency/roster", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          officerId: reassessFor.id,
          centerId: reassessCenter,
          // The input is wall-clock time in WAT (UTC+1), regardless of the browser's timezone.
          scheduledAt: `${reassessDate}:00+01:00`,
        }),
      });
      const name = reassessFor.name;
      await loadRoster();
      setReassessFor(null);
      setNotice(`Reassessment scheduled for ${name}.`);
    } catch (err) {
      setReassessError((err as Error).message);
    } finally {
      setReassessSaving(false);
    }
  };

  // Close modals on Escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setShowAddModal(false);
        setShowUploadModal(false);
        setReassessFor(null);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  const handleLogout = async () => {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } catch {}
    router.push("/auth");
  };

  const handleAddOfficerSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newOfficer.name.trim() || !newOfficer.badge.trim() || !newOfficer.unit.trim()) return;
    setSaving(true);
    setFormError("");
    try {
      await createOfficer(newOfficer);
      setNewOfficer(EMPTY_OFFICER);
      setShowAddModal(false);
      await loadRoster();
    } catch (err) {
      setFormError((err as Error).message);
    } finally {
      setSaving(false);
    }
  };

  // CSV columns: name,rank,service_no,unit (header row optional)
  const [uploadError, setUploadError] = useState("");
  const handleCsvUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setUploadFileName(file.name);
    setUploadError("");
    setUploadSuccess(false);
    const rows = (await file.text())
      .split(/\r?\n/)
      .map((l) => l.split(",").map((c) => c.trim().replace(/^"|"$/g, "")))
      .filter((r) => r.length >= 4 && r[0]);
    if (rows.length && /name/i.test(rows[0][0])) rows.shift();
    if (!rows.length) {
      setUploadError("No officer rows found. Expected columns: name, rank, service_no, unit.");
      return;
    }
    const failures: string[] = [];
    for (const [name, rank, badge, unit] of rows) {
      try {
        await createOfficer({ name, rank, badge, unit });
      } catch (err) {
        failures.push(`${badge || name}: ${(err as Error).message}`);
      }
    }
    await loadRoster();
    if (failures.length) {
      setUploadError(`${rows.length - failures.length} of ${rows.length} imported. Failed — ${failures.join("; ")}`);
    } else {
      setUploadSuccess(true);
      setTimeout(() => {
        setShowUploadModal(false);
        setUploadSuccess(false);
        setUploadFileName("");
      }, 1200);
    }
  };

  const filteredOfficers = officers.filter((o) => {
    const matchesSearch =
      o.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      o.badge.toLowerCase().includes(searchQuery.toLowerCase()) ||
      o.unit.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = statusFilter === "ALL" || o.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const determinations = officers.filter((o) => Boolean(o.determination));

  return (
    <div className="min-h-screen bg-[#0d1210] text-[#F8F9FA] flex flex-col font-sans">
      {/* Top Command Bar */}
      <header className="border-b border-[#ffffff14] bg-[#121814] sticky top-0 z-40">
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
                <span className="font-heading font-bold text-[17px] tracking-[0.12em] text-white">
                  ALETHIA
                </span>
                <span className="text-[10px] tracking-[0.08em] text-[#5fd18a] uppercase ml-2 border border-[#1B733966] bg-[#1B73391a] px-1.5 py-0.5 rounded-[2px]">
                  Agency Command
                </span>
              </div>
            </Link>
          </div>

          <div className="flex items-center gap-4">
            <div className="hidden sm:block text-right">
              <div className="text-[13px] font-semibold text-white">{me?.fullName ?? "—"}</div>
              <div className="text-[10.5px] text-[#8a908c]">{me?.agencyName ?? "—"}</div>
            </div>
            <button
              onClick={handleLogout}
              className="text-[12px] font-medium text-[#8a908c] hover:text-white px-3 py-1.5 border border-[#ffffff20] rounded-[2px] hover:border-white transition-colors cursor-pointer"
            >
              Sign Out
            </button>
          </div>
        </div>
      </header>

      {/* Screen Navigation Tabs */}
      <div className="border-b border-[#ffffff14] bg-[#121814]/60 backdrop-blur-sm">
        <div className="max-w-[1320px] mx-auto px-4 sm:px-6 flex gap-6">
          <button
            onClick={() => setScreen("officers")}
            className={`py-3.5 text-[14px] font-semibold border-b-2 transition-colors cursor-pointer flex items-center gap-2 ${
              screen === "officers"
                ? "border-[#5fd18a] text-white"
                : "border-transparent text-[#8a908c] hover:text-white"
            }`}
          >
            <span>Officers</span>
            <span className="text-[11px] bg-[#ffffff14] px-2 py-0.5 rounded-full text-white">
              {officers.length}
            </span>
          </button>
          <button
            onClick={() => setScreen("results")}
            className={`py-3.5 text-[14px] font-semibold border-b-2 transition-colors cursor-pointer flex items-center gap-2 ${
              screen === "results"
                ? "border-[#5fd18a] text-white"
                : "border-transparent text-[#8a908c] hover:text-white"
            }`}
          >
            <span>Results</span>
            <span className="text-[11px] bg-[#ffffff14] px-2 py-0.5 rounded-full text-white">
              {determinations.length}
            </span>
          </button>
        </div>
      </div>

      {/* Main Screen Content */}
      <main className="flex-1 max-w-[1320px] w-full mx-auto px-4 sm:px-6 py-8">
        {/* ======================================================== */}
        {/* SCREEN 1: OFFICERS                                       */}
        {/* ======================================================== */}
        {loadError && (
          <div role="alert" className="mb-5 p-3 border border-[#b83a2f55] bg-[#b83a2f1a] text-[#f87171] text-[13px] rounded-[2px] flex items-center justify-between gap-3">
            <span>Could not load roster: {loadError}</span>
            <button onClick={loadRoster} className="text-[12px] font-semibold underline cursor-pointer bg-transparent border-none text-[#f87171]">
              Retry
            </button>
          </div>
        )}
        {loading && !loadError && <div className="mb-5 text-[13px] text-[#8a908c]">Loading roster…</div>}
        {notice && (
          <div role="status" className="mb-5 p-3 border border-[#1B733966] bg-[#1B73391a] text-[#5fd18a] text-[13px] rounded-[2px] flex items-center justify-between gap-3">
            <span>✓ {notice}</span>
            <button onClick={() => setNotice("")} className="text-[12px] underline cursor-pointer bg-transparent border-none text-[#5fd18a]">
              Dismiss
            </button>
          </div>
        )}
        {screen === "officers" && (
          <div className="space-y-6">
            {/* Header & Primary Actions */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h1 className="font-heading font-bold text-2xl text-white">
                  Officer Intake &amp; Roster
                </h1>
                <p className="text-[13px] text-[#8a908c] mt-1">
                  Manage officer testing cohorts, schedule CBT sessions, and monitor intake progress.
                </p>
              </div>

              <div className="flex items-center gap-3">
                <button
                  onClick={() => setShowUploadModal(true)}
                  className="text-[13px] font-semibold text-white bg-[#18201a] border border-[#ffffff20] hover:border-white px-4 py-2.5 rounded-[2px] transition-colors cursor-pointer"
                >
                  Upload Roster (CSV)
                </button>
                <button
                  onClick={() => setShowAddModal(true)}
                  className="text-[13px] font-semibold text-white bg-[#1B7339] hover:bg-[#12562b] px-4 py-2.5 rounded-[2px] transition-colors cursor-pointer shadow-sm"
                >
                  + Add Officer
                </button>
              </div>
            </div>

            {/* Status Summary Pills */}
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
              {(["Scheduled", "In progress", "Awaiting review", "Certified fit", "Referred"] as OfficerStatus[]).map(
                (st) => {
                  const count = officers.filter((o) => o.status === st).length;
                  const cfg = STATUS_CONFIG[st];
                  return (
                    <div
                      key={st}
                      className="bg-[#121814] border border-[#ffffff14] p-3.5 rounded-[2px]"
                    >
                      <div className="text-[11px] font-semibold tracking-[0.06em] text-[#8a908c] uppercase">
                        {st}
                      </div>
                      <div className="flex items-center gap-2 mt-1.5">
                        <span
                          className="w-2 h-2 rounded-full"
                          style={{ backgroundColor: cfg.dot }}
                        />
                        <span className="font-heading font-bold text-xl text-white">
                          {count}
                        </span>
                      </div>
                    </div>
                  );
                }
              )}
            </div>

            {/* Filter Bar */}
            <div className="flex flex-col sm:flex-row gap-3">
              <input
                type="text"
                placeholder="Search by officer name, badge number, or unit..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="flex-1 bg-[#121814] border border-[#ffffff20] rounded-[2px] px-3.5 py-2.5 text-[13.5px] text-white placeholder-[#5c635e] focus:outline-none focus:border-[#1B7339]"
              />
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="bg-[#121814] border border-[#ffffff20] rounded-[2px] px-3.5 py-2.5 text-[13.5px] text-white cursor-pointer focus:outline-none focus:border-[#1B7339]"
              >
                <option value="ALL">All Statuses</option>
                <option value="Scheduled">Scheduled</option>
                <option value="In progress">In progress</option>
                <option value="Awaiting review">Awaiting review</option>
                <option value="Certified fit">Certified fit</option>
                <option value="Referred">Referred</option>
              </select>
            </div>

            {/* Officers Table */}
            <div className="bg-[#121814] border border-[#ffffff14] rounded-[2px] overflow-x-auto">
              <table className="w-full text-left text-[13px]">
                <thead className="bg-[#18201a] text-[#8a908c] uppercase tracking-[0.08em] text-[11px] border-b border-[#ffffff14]">
                  <tr>
                    <th className="py-3 px-4 font-semibold">Officer / Rank</th>
                    <th className="py-3 px-4 font-semibold">Service Badge</th>
                    <th className="py-3 px-4 font-semibold">Unit Command</th>
                    <th className="py-3 px-4 font-semibold">Assigned CBT Center</th>
                    <th className="py-3 px-4 font-semibold">Status</th>
                    <th className="py-3 px-4 font-semibold text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#ffffff0a]">
                  {filteredOfficers.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-8 text-center text-[#8a908c]">
                        No officers found matching your criteria.
                      </td>
                    </tr>
                  ) : (
                    filteredOfficers.map((off) => {
                      const cfg = STATUS_CONFIG[off.status];
                      return (
                        <tr key={off.id} className="hover:bg-white/[0.02] transition-colors">
                          <td className="py-3.5 px-4 font-medium text-white">
                            <div>{off.name}</div>
                            <div className="text-[11px] text-[#8a908c]">{off.rank}</div>
                          </td>
                          <td className="py-3.5 px-4 font-mono text-[#a7ada9]">
                            {off.badge}
                          </td>
                          <td className="py-3.5 px-4 text-[#a7ada9]">{off.unit}</td>
                          <td className="py-3.5 px-4 text-[#a7ada9]">
                            <div>{off.assignedCenter}</div>
                            <div className="text-[11px] text-[#5c635e]">{formatDateTimeWAT(off.assignedDate)}</div>
                          </td>
                          <td className="py-3.5 px-4">
                            <span
                              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[2px] text-[11.5px] font-semibold"
                              style={{ backgroundColor: cfg.bg, color: cfg.text }}
                            >
                              <span
                                className="w-1.5 h-1.5 rounded-full"
                                style={{ backgroundColor: cfg.dot }}
                              />
                              {off.status}
                            </span>
                          </td>
                          <td className="py-3.5 px-4 text-right">
                            {(off.status === "Certified fit" || off.status === "Referred") && (
                              <button
                                onClick={() => openReassess(off)}
                                className="text-[12px] font-semibold text-[#5fd18a] hover:underline cursor-pointer bg-transparent border-none"
                              >
                                Schedule reassessment
                              </button>
                            )}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ======================================================== */}
        {/* SCREEN 2: RESULTS (Signed-off Determinations)             */}
        {/* ======================================================== */}
        {screen === "results" && (
          <div className="space-y-6">
            <div>
              <h1 className="font-heading font-bold text-2xl text-white">
                Clinical Determinations &amp; Certificates
              </h1>
              <p className="text-[13px] text-[#8a908c] mt-1">
                Fitness-for-duty determinations and referrals signed off by the reviewing psychiatrist.
              </p>
            </div>

            <div className="bg-[#121814] border border-[#ffffff14] rounded-[2px] overflow-x-auto">
              <table className="w-full text-left text-[13px]">
                <thead className="bg-[#18201a] text-[#8a908c] uppercase tracking-[0.08em] text-[11px] border-b border-[#ffffff14]">
                  <tr>
                    <th className="py-3 px-4 font-semibold">Officer / Badge</th>
                    <th className="py-3 px-4 font-semibold">Unit Command</th>
                    <th className="py-3 px-4 font-semibold">Determination</th>
                    <th className="py-3 px-4 font-semibold">Operational Limitations</th>
                    <th className="py-3 px-4 font-semibold">Reviewing Clinician</th>
                    <th className="py-3 px-4 font-semibold">Validity Dates</th>
                    <th className="py-3 px-4 font-semibold text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#ffffff0a]">
                  {determinations.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-8 text-center text-[#8a908c]">
                        No determinations signed yet.
                      </td>
                    </tr>
                  ) : (
                    determinations.map((det) => {
                      const isReferred = det.determination === "REFERRED";
                      const isOverdue =
                        isReferred && det.expiresDate
                          ? new Date(det.expiresDate).getTime() < nowTimestamp
                          : false;

                      return (
                        <tr key={det.id} className="hover:bg-white/[0.02] transition-colors">
                          <td className="py-3.5 px-4 font-medium text-white">
                            <div>{det.name}</div>
                            <div className="text-[11px] font-mono text-[#8a908c]">{det.badge}</div>
                          </td>
                          <td className="py-3.5 px-4 text-[#a7ada9]">{det.unit}</td>
                          <td className="py-3.5 px-4">
                            <div className="flex items-center gap-2">
                              <span
                                className={`inline-block px-2.5 py-1 rounded-[2px] text-[11.5px] font-bold ${
                                  det.determination === "FIT"
                                    ? "bg-[#1B73391f] text-[#5fd18a]"
                                    : "bg-[#b83a2f1f] text-[#f87171]"
                                }`}
                              >
                                {det.determination}
                              </span>
                              {isOverdue && (
                                <span className="bg-[#b83a2f26] text-[#f87171] border border-[#b83a2f55] px-1.5 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider">
                                  Overdue
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="py-3.5 px-4 text-[#a7ada9] max-w-[280px]">
                            {det.limitations ?? (det.determination === "FIT" ? "No restrictions recorded" : "—")}
                          </td>
                          <td className="py-3.5 px-4 text-[#a7ada9]">
                            {det.reviewedBy ?? "—"}
                          </td>
                          <td className="py-3.5 px-4 text-[#8a908c]">
                            <div>Issued: {formatDate(det.issueDate)}</div>
                            <div className={`text-[11px] ${isOverdue ? "text-[#f87171] font-semibold" : ""}`}>
                              Due: {formatDate(det.expiresDate)}
                            </div>
                          </td>
                          <td className="py-3.5 px-4 text-right">
                            {det.certNumber ? (
                              <Link
                                href={`/certificates/${encodeURIComponent(det.certNumber)}`}
                                className={`text-[12px] font-semibold hover:underline cursor-pointer ${
                                  isReferred ? "text-[#f87171]" : "text-[#5fd18a]"
                                }`}
                              >
                                {isReferred ? "View Referral →" : "View Certificate →"}
                              </Link>
                            ) : (
                              <span className="text-[12px] text-[#5c635e]">—</span>
                            )}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </main>

      {/* Add Officer Modal (Closes on backdrop click & Escape) */}
      {showAddModal && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowAddModal(false);
          }}
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div className="bg-[#121814] border border-[#ffffff20] rounded-[3px] p-6 max-w-md w-full relative">
            <button
              onClick={() => setShowAddModal(false)}
              className="absolute top-4 right-4 text-[#8a908c] hover:text-white text-lg font-bold"
            >
              ✕
            </button>
            <h3 className="font-heading font-bold text-lg text-white mb-4">
              Add Officer to Intake Roster
            </h3>
            <form onSubmit={handleAddOfficerSubmit} className="space-y-4 text-left">
              {formError && (
                <div role="alert" className="p-2.5 border border-[#b83a2f55] bg-[#b83a2f1a] text-[#f87171] text-[12.5px] rounded-[2px]">
                  {formError}
                </div>
              )}
              <div>
                <label className="block text-[12px] text-[#8a908c] uppercase font-semibold mb-1">
                  Full Name
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Insp. K. Okafor"
                  value={newOfficer.name}
                  onChange={(e) => setNewOfficer({ ...newOfficer, name: e.target.value })}
                  className="w-full bg-[#18201a] border border-[#ffffff20] rounded-[2px] px-3 py-2 text-[13.5px] text-white focus:outline-none focus:border-[#1B7339]"
                />
              </div>

              <div>
                <label className="block text-[12px] text-[#8a908c] uppercase font-semibold mb-1">
                  Rank
                </label>
                <select
                  value={newOfficer.rank}
                  onChange={(e) => setNewOfficer({ ...newOfficer, rank: e.target.value })}
                  className="w-full bg-[#18201a] border border-[#ffffff20] rounded-[2px] px-3 py-2 text-[13.5px] text-white focus:outline-none focus:border-[#1B7339]"
                >
                  <option value="Constable">Constable</option>
                  <option value="Corporal">Corporal</option>
                  <option value="Sergeant">Sergeant</option>
                  <option value="Inspector">Inspector</option>
                  <option value="Asst. Superintendent">Asst. Superintendent</option>
                  <option value="Deputy Superintendent">Deputy Superintendent</option>
                </select>
              </div>

              <div>
                <label className="block text-[12px] text-[#8a908c] uppercase font-semibold mb-1">
                  Service / Badge Number
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. NPF/AR/492100"
                  value={newOfficer.badge}
                  onChange={(e) => setNewOfficer({ ...newOfficer, badge: e.target.value })}
                  className="w-full bg-[#18201a] border border-[#ffffff20] rounded-[2px] px-3 py-2 text-[13.5px] text-white font-mono focus:outline-none focus:border-[#1B7339]"
                />
              </div>

              <div>
                <label className="block text-[12px] text-[#8a908c] uppercase font-semibold mb-1">
                  Unit Command
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Lagos State Police Command (RRS)"
                  value={newOfficer.unit}
                  onChange={(e) => setNewOfficer({ ...newOfficer, unit: e.target.value })}
                  className="w-full bg-[#18201a] border border-[#ffffff20] rounded-[2px] px-3 py-2 text-[13.5px] text-white focus:outline-none focus:border-[#1B7339]"
                />
              </div>

              <div>
                <label className="block text-[12px] text-[#8a908c] uppercase font-semibold mb-1">
                  Assigned CBT Center
                </label>
                <select
                  value={newOfficer.centerId}
                  onChange={(e) => setNewOfficer({ ...newOfficer, centerId: e.target.value })}
                  className="w-full bg-[#18201a] border border-[#ffffff20] rounded-[2px] px-3 py-2 text-[13.5px] text-white focus:outline-none focus:border-[#1B7339]"
                >
                  <option value="">Not yet assigned</option>
                  {centers.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} ({c.state})
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex gap-3 pt-3">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="flex-1 py-2 text-[13px] font-semibold text-[#8a908c] border border-[#ffffff20] rounded-[2px] hover:text-white cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="flex-1 py-2 text-[13px] font-semibold text-white bg-[#1B7339] hover:bg-[#12562b] rounded-[2px] cursor-pointer disabled:opacity-50"
                >
                  {saving ? "Adding…" : "Add Officer"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* CSV Upload Modal */}
      {showUploadModal && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowUploadModal(false);
          }}
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div className="bg-[#121814] border border-[#ffffff20] rounded-[3px] p-6 max-w-md w-full text-center relative">
            <button
              onClick={() => setShowUploadModal(false)}
              className="absolute top-4 right-4 text-[#8a908c] hover:text-white text-lg font-bold"
            >
              ✕
            </button>
            <h3 className="font-heading font-bold text-lg text-white mb-2">
              Batch Upload Officer Roster
            </h3>
            <p className="text-[13px] text-[#8a908c] mb-5">
              Upload a CSV with columns: name, rank, service_no, unit (header row optional).
            </p>
            {uploadError && (
              <div role="alert" className="mb-4 p-2.5 border border-[#b83a2f55] bg-[#b83a2f1a] text-[#f87171] text-[12.5px] rounded-[2px] text-left">
                {uploadError}
              </div>
            )}

            <div className="border-2 border-dashed border-[#ffffff20] hover:border-[#1B7339] p-6 rounded-[2px] mb-4 transition-colors">
              <input
                type="file"
                accept=".csv"
                onChange={handleCsvUpload}
                id="csv-file-input"
                className="hidden"
              />
              <label htmlFor="csv-file-input" className="cursor-pointer block">
                <div className="text-[14px] font-semibold text-[#5fd18a] mb-1">
                  {uploadFileName ? uploadFileName : "Select CSV File"}
                </div>
                <div className="text-[11.5px] text-[#8a908c]">
                  {uploadSuccess
                    ? "✓ File parsed and scheduled successfully"
                    : "Click to browse or drop file here"}
                </div>
              </label>
            </div>

            <button
              onClick={() => setShowUploadModal(false)}
              className="w-full py-2 text-[13px] font-semibold text-[#8a908c] border border-[#ffffff20] rounded-[2px] hover:text-white cursor-pointer"
            >
              Close
            </button>
          </div>
        </div>
      )}

      {/* Schedule Reassessment Modal */}
      {reassessFor && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) setReassessFor(null);
          }}
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <form
            onSubmit={handleScheduleReassessment}
            className="bg-[#121814] border border-[#ffffff20] rounded-[3px] p-6 max-w-md w-full space-y-4 text-left"
          >
            <div>
              <h3 className="font-heading font-bold text-lg text-white">Schedule Reassessment</h3>
              <p className="text-[12.5px] text-[#8a908c] mt-1">
                {reassessFor.name} &middot; {reassessFor.badge} &middot; currently {reassessFor.status}
              </p>
            </div>
            {reassessError && (
              <div role="alert" className="p-2.5 border border-[#b83a2f55] bg-[#b83a2f1a] text-[#f87171] text-[12.5px] rounded-[2px]">
                {reassessError}
              </div>
            )}
            <div>
              <label htmlFor="reassess-center" className="block text-[12px] text-[#8a908c] uppercase font-semibold mb-1">
                CBT Center
              </label>
              <select
                id="reassess-center"
                required
                value={reassessCenter}
                onChange={(e) => setReassessCenter(e.target.value)}
                className="w-full bg-[#18201a] border border-[#ffffff20] rounded-[2px] px-3 py-2 text-[13.5px] text-white focus:outline-none focus:border-[#1B7339]"
              >
                <option value="">Select a center…</option>
                {centers.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.state})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="reassess-date" className="block text-[12px] text-[#8a908c] uppercase font-semibold mb-1">
                Date &amp; time (WAT)
              </label>
              <input
                id="reassess-date"
                type="datetime-local"
                required
                value={reassessDate}
                min={watLocalInput(new Date(nowTimestamp))}
                onChange={(e) => setReassessDate(e.target.value)}
                className="w-full bg-[#18201a] border border-[#ffffff20] rounded-[2px] px-3 py-2 text-[13.5px] text-white focus:outline-none focus:border-[#1B7339] [color-scheme:dark]"
              />
            </div>
            <div className="flex gap-3 pt-2">
              <button
                type="button"
                onClick={() => setReassessFor(null)}
                className="flex-1 py-2 text-[13px] font-semibold text-[#8a908c] border border-[#ffffff20] rounded-[2px] hover:text-white cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={reassessSaving}
                className="flex-1 py-2 text-[13px] font-semibold text-white bg-[#1B7339] hover:bg-[#12562b] rounded-[2px] cursor-pointer disabled:opacity-50"
              >
                {reassessSaving ? "Scheduling…" : "Schedule"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
