"use client";

import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import React, { useState, useEffect } from "react";

type Role = "AGENCY_ADMIN" | "PSYCHIATRIST" | "CLINICAL_LEAD" | "PROCTOR" | "SYSTEM_ADMIN";
type Stage = "LOGIN" | "MFA" | "SELECT_AGENCY" | "OFFICER_LOOKUP";

interface AssignedStation {
  id: string;
  code: string;
  name: string;
  command: string;
  workstations: number;
  cohortSize: number;
}

const ASSIGNED_STATIONS: AssignedStation[] = [
  {
    id: "st-14",
    code: "STATION #14",
    name: "Abuja Central Hub",
    command: "FCT Police Command",
    workstations: 12,
    cohortSize: 45,
  },
  {
    id: "st-04",
    code: "STATION #04",
    name: "Ikeja Verified CBT Center",
    command: "Lagos State Police Command",
    workstations: 20,
    cohortSize: 80,
  },
  {
    id: "st-09",
    code: "STATION #09",
    name: "Port Harcourt Security Center",
    command: "Rivers State Command",
    workstations: 15,
    cohortSize: 30,
  },
  {
    id: "st-21",
    code: "STATION #21",
    name: "Kano Command CBT Hub",
    command: "Kano State Police Command",
    workstations: 10,
    cohortSize: 25,
  },
];

interface Officer {
  name: string;
  rank: string;
  serviceNo: string;
  agency: string;
}

const DEMO_OFFICERS: Officer[] = [
  {
    name: "Insp. A. Bello",
    rank: "Inspector",
    serviceNo: "NPF/AR/118432",
    agency: "Nigeria Police Force",
  },
  {
    name: "Sgt. O. Chukwu",
    rank: "Sergeant",
    serviceNo: "NPF/AR/204918",
    agency: "Nigeria Police Force",
  },
  {
    name: "Cpl. E. Danjuma",
    rank: "Corporal",
    serviceNo: "NSCDC/FCT/88319",
    agency: "Civil Defence Corps",
  },
  {
    name: "Sub-Insp. M. Suleiman",
    rank: "Sub-Inspector",
    serviceNo: "NPF/AR/301294",
    agency: "Nigeria Police Force",
  },
];

export default function AuthPage() {
  const router = useRouter();

  // Auth State
  const [stage, setStage] = useState<Stage>("LOGIN");
  const [role, setRole] = useState<Role>("PROCTOR");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberStation, setRememberStation] = useState(false);
  const [error, setError] = useState("");

  // MFA State
  const [otp, setOtp] = useState(["", "", "", "", "", ""]);
  const [otpTimer, setOtpTimer] = useState(300);

  // Forgot Password Drawer State
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [resetEmail, setResetEmail] = useState("");
  const [resetSent, setResetSent] = useState(false);

  // Proctor Agency & Officer State
  const [selectedStation, setSelectedStation] = useState<AssignedStation | null>(null);
  const [officerTab, setOfficerTab] = useState<"SEARCH" | "CREATE">("SEARCH");
  const [searchQuery, setSearchQuery] = useState("");
  const [newOfficer, setNewOfficer] = useState({
    name: "",
    rank: "Inspector",
    serviceNo: "",
    agency: "Nigeria Police Force",
  });

  const MFA_ROLES: Role[] = ["PSYCHIATRIST", "CLINICAL_LEAD", "PROCTOR", "SYSTEM_ADMIN"];

  useEffect(() => {
    let timer: NodeJS.Timeout;
    if (stage === "MFA" && otpTimer > 0) {
      timer = setInterval(() => setOtpTimer((t) => t - 1), 1000);
    }
    return () => clearInterval(timer);
  }, [stage, otpTimer]);

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password) {
      setError("Please fill in both email and password.");
      return;
    }
    setError("");

    if (MFA_ROLES.includes(role)) {
      setStage("MFA");
    } else {
      routePostAuth();
    }
  };

  const handleMfaSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const code = otp.join("");
    if (code.length < 6) {
      setError("Please enter the 6-digit MFA verification code.");
      return;
    }
    setError("");
    routePostAuth();
  };

  const routePostAuth = () => {
    if (role === "PROCTOR") {
      router.push("/proctor");
    } else if (role === "PSYCHIATRIST") {
      router.push("/psychiatrist");
    } else if (role === "CLINICAL_LEAD") {
      router.push("/clinical-lead");
    } else if (role === "SYSTEM_ADMIN") {
      router.push("/system-admin");
    } else {
      router.push("/agency");
    }
  };

  const handleSelectStation = (st: AssignedStation) => {
    setSelectedStation(st);
    setStage("OFFICER_LOOKUP");
  };

  const handleLaunchStationForOfficer = (off: Officer) => {
    if (!selectedStation) return;
    const query = new URLSearchParams({
      stationId: selectedStation.id,
      stationName: selectedStation.name,
      officerName: off.name,
      officerRank: off.rank,
      serviceNo: off.serviceNo,
      agency: off.agency,
    }).toString();
    router.push(`/officer-station?${query}`);
  };

  const handleCreateAndLaunch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newOfficer.name.trim() || !newOfficer.serviceNo.trim()) return;
    handleLaunchStationForOfficer(newOfficer);
  };

  const filteredOfficers = DEMO_OFFICERS.filter(
    (o) =>
      o.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      o.serviceNo.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="min-h-screen bg-[#0d1210] text-[#F8F9FA] relative flex items-center justify-center p-6 font-sans overflow-hidden">
      {/* Background 52px Grid */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          backgroundImage:
            "linear-gradient(#ffffff08 1px, transparent 1px), linear-gradient(90deg, #ffffff08 1px, transparent 1px)",
          backgroundSize: "52px 52px",
        }}
      />

      {/* Security Status Ribbon */}
      <div className="absolute top-5 left-1/2 -translate-x-1/2 flex items-center gap-2.5 text-[11px] tracking-[0.12em] text-[#5fd18a] border border-[#1B733955] bg-[#1B73391a] px-3.5 py-1.5 rounded-[2px] z-10 font-heading">
        <span className="w-1.5 h-1.5 rounded-full bg-[#5fd18a] shadow-[0_0_0_3px_#5fd18a33]" />
        SECURED &middot; HTTPS / TLS 1.3
      </div>

      <div className="relative z-10 w-full max-w-lg my-12">
        {/* Brand Header */}
        <Link href="/" className="flex items-center gap-3 justify-center mb-7 group">
          <Image
            src="/ALETHIA.png"
            alt="Alethia Logo"
            width={40}
            height={40}
            className="h-10 w-auto object-contain shrink-0 rounded-[2px]"
          />
          <div className="leading-snug text-left">
            <div className="font-heading font-bold text-[20px] tracking-[0.14em] text-white">
              ALETHIA
            </div>
            <div className="text-[10px] tracking-[0.06em] text-[#8a908c]">
              by Chorus Technology Limited
            </div>
          </div>
        </Link>

        {/* AUTH CARD */}
        <div className="bg-[#121814] border border-[#ffffff1a] rounded-[4px] overflow-hidden shadow-2xl">
          {/* Stage Progress Bar (Only during auth) */}
          {(stage === "LOGIN" || stage === "MFA") && (
            <div className="flex text-[10.5px] tracking-[0.14em] font-heading font-semibold border-b border-[#ffffff14]">
              <div
                className={`flex-1 p-3.5 border-r border-[#ffffff14] ${
                  stage === "LOGIN"
                    ? "text-[#5fd18a] bg-[#1B733914]"
                    : "text-[#8a908c] bg-transparent"
                }`}
              >
                01 &middot; CREDENTIALS
              </div>
              <div
                className={`flex-1 p-3.5 ${
                  stage === "MFA"
                    ? "text-[#5fd18a] bg-[#1B733914]"
                    : "text-[#5c635e] bg-transparent"
                }`}
              >
                02 &middot; MFA VERIFY
              </div>
            </div>
          )}

          <div className="p-7 sm:p-9">
            {/* ===== STAGE 1: LOGIN CREDENTIALS ===== */}
            {stage === "LOGIN" && (
              <form onSubmit={handleLogin}>
                <h1 className="font-heading font-bold text-2xl text-white">
                  Portal Access
                </h1>
                <p className="text-[13.5px] text-[#8a908c] mt-2 leading-relaxed">
                  Authenticate to route to your role's workspace.
                </p>

                {error && (
                  <div className="mt-4 text-[12.5px] text-[#e8897f] bg-[#b83a2f1a] border border-[#b83a2f66] p-3 rounded-[2px]">
                    {error}
                  </div>
                )}

                {/* Field: Role */}
                <div className="mt-5">
                  <label className="block text-[11.5px] font-semibold tracking-[0.1em] text-[#a7ada9] uppercase">
                    ROLE
                  </label>
                  <select
                    value={role}
                    onChange={(e) => setRole(e.target.value as Role)}
                    className="w-full mt-2 bg-[#0d1210] text-[#F8F9FA] border border-[#ffffff26] rounded-[2px] p-3 font-sans text-[14px] cursor-pointer focus:outline-none focus:border-[#5fd18a]"
                  >
                    <option value="PROCTOR">Proctor (CBT Station Lead)</option>
                    <option value="PSYCHIATRIST">Psychiatrist (Clinical Reviewer)</option>
                    <option value="CLINICAL_LEAD">Clinical Lead (Senior Oversight)</option>
                    <option value="AGENCY_ADMIN">Agency Admin (Command)</option>
                    <option value="SYSTEM_ADMIN">System Admin</option>
                  </select>
                  <div className="mt-2 text-[11.5px] text-[#5fd18a] flex items-center gap-1.5">
                    &bull; Multi-factor authentication enabled for this role
                  </div>
                </div>

                {/* Field: Email / Username */}
                <div className="mt-4">
                  <label className="block text-[11.5px] font-semibold tracking-[0.1em] text-[#a7ada9] uppercase">
                    EMAIL OR USERNAME
                  </label>
                  <input
                    type="text"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="proctor.ikeja@alethia.gov.ng"
                    className="w-full mt-2 bg-[#0d1210] text-[#F8F9FA] border border-[#ffffff26] rounded-[2px] p-3 font-sans text-[14px] focus:outline-none focus:border-[#5fd18a]"
                  />
                </div>

                {/* Field: Password */}
                <div className="mt-4">
                  <label className="block text-[11.5px] font-semibold tracking-[0.1em] text-[#a7ada9] uppercase">
                    PASSWORD
                  </label>
                  <div className="relative mt-2">
                    <input
                      type={showPassword ? "text" : "password"}
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••••••"
                      className="w-full bg-[#0d1210] text-[#F8F9FA] border border-[#ffffff26] rounded-[2px] py-3 pl-3 pr-16 font-sans text-[14px] focus:outline-none focus:border-[#5fd18a]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-2 top-1/2 -translate-y-1/2 text-[#8a908c] hover:text-white font-heading text-[11px] font-semibold tracking-[0.08em] px-2 py-1 cursor-pointer"
                    >
                      {showPassword ? "HIDE" : "SHOW"}
                    </button>
                  </div>
                </div>

                {/* Remember Station (Proctor role only) */}
                {role === "PROCTOR" && (
                  <label className="flex items-center gap-2.5 mt-4 cursor-pointer text-[13px] text-[#cdd2ce]">
                    <input
                      type="checkbox"
                      checked={rememberStation}
                      onChange={(e) => setRememberStation(e.target.checked)}
                      className="accent-[#1B7339] w-4 h-4 rounded-[2px] cursor-pointer"
                    />
                    <span>Remember this station node for quick intake</span>
                  </label>
                )}

                {/* Submit Button */}
                <button
                  type="submit"
                  className="w-full mt-6 bg-[#1B7339] hover:bg-[#12562b] text-white font-semibold text-[15px] p-3.5 rounded-[2px] transition-colors cursor-pointer"
                >
                  Continue to MFA &rarr;
                </button>

                <div className="text-center mt-4">
                  <button
                    type="button"
                    onClick={() => setDrawerOpen(true)}
                    className="text-[#5fd18a] hover:underline text-[13px] font-medium bg-transparent border-none cursor-pointer"
                  >
                    Forgot password?
                  </button>
                </div>
              </form>
            )}

            {/* ===== STAGE 2: MFA VERIFICATION ===== */}
            {stage === "MFA" && (
              <div>
                <button
                  onClick={() => setStage("LOGIN")}
                  className="text-[#8a908c] hover:text-white text-[12.5px] bg-transparent border-none cursor-pointer mb-2"
                >
                  &larr; Back to login
                </button>
                <h1 className="font-heading font-bold text-2xl text-white mt-2">
                  Multi-Factor Verification
                </h1>
                <p className="text-[13.5px] text-[#8a908c] mt-2 leading-relaxed">
                  Enter the 6-digit verification code from your authenticator app.
                </p>

                {error && (
                  <div className="mt-4 text-[12.5px] text-[#e8897f] bg-[#b83a2f1a] border border-[#b83a2f66] p-3 rounded-[2px]">
                    {error}
                  </div>
                )}

                <form onSubmit={handleMfaSubmit} className="mt-6">
                  <div className="flex gap-2 justify-between">
                    {otp.map((digit, idx) => (
                      <input
                        key={idx}
                        id={`otp-box-${idx}`}
                        type="text"
                        maxLength={1}
                        value={digit}
                        onChange={(e) => {
                          const val = e.target.value.replace(/\D/g, "").slice(-1);
                          const nextOtp = [...otp];
                          nextOtp[idx] = val;
                          setOtp(nextOtp);
                          if (val && idx < 5) {
                            const nextBox = document.getElementById(`otp-box-${idx + 1}`);
                            nextBox?.focus();
                          }
                        }}
                        onKeyDown={(e) => {
                          if (e.key === "Backspace" && !digit && idx > 0) {
                            const prevBox = document.getElementById(`otp-box-${idx - 1}`);
                            prevBox?.focus();
                          }
                        }}
                        className="w-12 h-14 text-center bg-[#0d1210] text-[#F8F9FA] border border-[#ffffff26] rounded-[3px] font-heading font-bold text-2xl focus:outline-none focus:border-[#5fd18a]"
                      />
                    ))}
                  </div>

                  <div className="flex items-center justify-between mt-5 text-[12.5px] text-[#8a908c]">
                    <span>
                      Code expires in{" "}
                      <strong className="font-heading text-white">
                        {Math.floor(otpTimer / 60)}:
                        {String(otpTimer % 60).padStart(2, "0")}
                      </strong>
                    </span>
                    <button
                      type="button"
                      onClick={() => setOtpTimer(300)}
                      className="text-[#5fd18a] hover:underline bg-transparent border-none cursor-pointer font-semibold"
                    >
                      Resend code
                    </button>
                  </div>

                  <button
                    type="submit"
                    className="w-full mt-6 bg-[#1B7339] hover:bg-[#12562b] text-white font-semibold text-[15px] p-3.5 rounded-[2px] transition-colors cursor-pointer"
                  >
                    Verify &amp; Continue
                  </button>
                </form>
              </div>
            )}

            {/* ===== STAGE 3: PROCTOR - SELECT AGENCY ===== */}
            {stage === "SELECT_AGENCY" && (
              <div>
                <div className="flex items-center gap-2 text-[11px] font-semibold tracking-[0.14em] text-[#5fd18a] uppercase font-heading">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#5fd18a]" />
                  PROCTOR AUTHORIZATION CLEARANCE
                </div>

                <h1 className="font-heading font-bold text-2xl text-white mt-2 mb-1">
                  Select Agency
                </h1>
                <p className="text-[13.5px] text-[#8a908c] mb-6 leading-relaxed">
                  Select an assigned police station / agency CBT center to begin officer intake &amp; assessment sessions.
                </p>

                <div className="space-y-3">
                  {ASSIGNED_STATIONS.map((st) => (
                    <button
                      key={st.id}
                      onClick={() => handleSelectStation(st)}
                      className="w-full text-left p-4.5 bg-[#0d1210] hover:bg-[#1B73391a] border border-[#ffffff26] hover:border-[#5fd18a] rounded-[3px] transition-all cursor-pointer group"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-heading font-bold text-[11px] tracking-[0.12em] text-[#5fd18a] uppercase">
                          {st.code}
                        </span>
                        <span className="text-[11px] text-[#8a908c] font-mono">
                          {st.workstations} Workstations
                        </span>
                      </div>
                      <div className="font-heading font-bold text-[18px] text-white mt-1 group-hover:text-[#5fd18a] transition-colors">
                        {st.name}
                      </div>
                      <div className="text-[12.5px] text-[#8a908c] mt-1 flex items-center justify-between">
                        <span>{st.command}</span>
                        <span className="text-[#cdd2ce] font-semibold group-hover:translate-x-1 transition-transform">
                          Select &rarr;
                        </span>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* ===== STAGE 4: PROCTOR - OFFICER LOOKUP / CREATE ===== */}
            {stage === "OFFICER_LOOKUP" && selectedStation && (
              <div>
                <button
                  onClick={() => setStage("SELECT_AGENCY")}
                  className="text-[#8a908c] hover:text-white text-[12px] bg-transparent border-none cursor-pointer mb-2"
                >
                  &larr; Change Station ({selectedStation.name})
                </button>

                <div className="p-3 bg-[#0d1210] border border-[#1B733955] rounded-[2px] mb-4 text-[12px] text-[#5fd18a] flex items-center justify-between font-heading font-semibold">
                  <span>AGENCY: {selectedStation.name.toUpperCase()}</span>
                  <span>{selectedStation.code}</span>
                </div>

                <h1 className="font-heading font-bold text-2xl text-white">
                  Officer Intake &amp; Registration
                </h1>
                <p className="text-[13.5px] text-[#8a908c] mt-1 mb-5 leading-relaxed">
                  Search for candidate officer in station roster or manually register a new profile.
                </p>

                {/* Tabs */}
                <div className="flex border-b border-[#ffffff1a] mb-5">
                  <button
                    onClick={() => setOfficerTab("SEARCH")}
                    className={`flex-1 pb-2.5 font-heading text-[13px] font-semibold border-b-2 cursor-pointer transition-colors ${
                      officerTab === "SEARCH"
                        ? "border-[#5fd18a] text-[#5fd18a]"
                        : "border-transparent text-[#8a908c] hover:text-white"
                    }`}
                  >
                    Search Roster
                  </button>
                  <button
                    onClick={() => setOfficerTab("CREATE")}
                    className={`flex-1 pb-2.5 font-heading text-[13px] font-semibold border-b-2 cursor-pointer transition-colors ${
                      officerTab === "CREATE"
                        ? "border-[#5fd18a] text-[#5fd18a]"
                        : "border-transparent text-[#8a908c] hover:text-white"
                    }`}
                  >
                    + Create Profile
                  </button>
                </div>

                {/* Tab Content 1: Search */}
                {officerTab === "SEARCH" && (
                  <div className="space-y-4">
                    <input
                      type="text"
                      placeholder="Search name or service no. (e.g. Bello or NPF/AR/118432)..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="w-full bg-[#0d1210] text-white border border-[#ffffff26] rounded-[2px] p-3 text-[13.5px] focus:outline-none focus:border-[#5fd18a]"
                    />

                    <div className="space-y-2.5 max-h-[260px] overflow-y-auto pr-1">
                      {filteredOfficers.map((off, idx) => (
                        <div
                          key={idx}
                          className="p-3.5 bg-[#0d1210] border border-[#ffffff14] rounded-[2px] flex items-center justify-between"
                        >
                          <div>
                            <div className="font-heading font-semibold text-[15px] text-white">
                              {off.name}
                            </div>
                            <div className="text-[12px] text-[#8a908c]">
                              {off.rank} &bull; {off.serviceNo} &bull; {off.agency}
                            </div>
                          </div>
                          <button
                            onClick={() => handleLaunchStationForOfficer(off)}
                            className="bg-[#1B7339] hover:bg-[#12562b] text-white font-semibold text-[12.5px] px-3.5 py-2 rounded-[2px] cursor-pointer transition-colors"
                          >
                            Launch Station &rarr;
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Tab Content 2: Create Profile */}
                {officerTab === "CREATE" && (
                  <form onSubmit={handleCreateAndLaunch} className="space-y-3.5">
                    <div>
                      <label className="block text-[11px] font-semibold tracking-[0.1em] text-[#a7ada9] uppercase mb-1">
                        OFFICER FULL NAME *
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="e.g. Insp. A. Bello"
                        value={newOfficer.name}
                        onChange={(e) => setNewOfficer({ ...newOfficer, name: e.target.value })}
                        className="w-full bg-[#0d1210] text-white border border-[#ffffff26] rounded-[2px] p-2.5 text-[13.5px] focus:outline-none focus:border-[#5fd18a]"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11px] font-semibold tracking-[0.1em] text-[#a7ada9] uppercase mb-1">
                          RANK *
                        </label>
                        <select
                          value={newOfficer.rank}
                          onChange={(e) => setNewOfficer({ ...newOfficer, rank: e.target.value })}
                          className="w-full bg-[#0d1210] text-white border border-[#ffffff26] rounded-[2px] p-2.5 text-[13.5px] focus:outline-none focus:border-[#5fd18a]"
                        >
                          <option value="Constable">Constable</option>
                          <option value="Corporal">Corporal</option>
                          <option value="Sergeant">Sergeant</option>
                          <option value="Inspector">Inspector</option>
                          <option value="Assistant Sup. (ASP)">ASP</option>
                          <option value="Deputy Sup. (DSP)">DSP</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-[11px] font-semibold tracking-[0.1em] text-[#a7ada9] uppercase mb-1">
                          SERVICE NO. *
                        </label>
                        <input
                          type="text"
                          required
                          placeholder="NPF/AR/XXXXXX"
                          value={newOfficer.serviceNo}
                          onChange={(e) => setNewOfficer({ ...newOfficer, serviceNo: e.target.value })}
                          className="w-full bg-[#0d1210] text-white border border-[#ffffff26] rounded-[2px] p-2.5 text-[13.5px] focus:outline-none focus:border-[#5fd18a]"
                        />
                      </div>
                    </div>

                    <button
                      type="submit"
                      className="w-full mt-3 bg-[#1B7339] hover:bg-[#12562b] text-white font-semibold text-[14px] p-3 rounded-[2px] transition-colors cursor-pointer"
                    >
                      Create Profile &amp; Launch Station &rarr;
                    </button>
                  </form>
                )}
              </div>
            )}
          </div>
        </div>

        <p className="text-center text-[11px] text-[#5c635e] mt-5 leading-relaxed">
          Every attempt is recorded to <strong className="text-[#8a908c]">audit_logs</strong> (LOGIN_ATTEMPT &middot; SUCCESS/FAILED).<br />
          &copy; 2026 Chorus Technology Limited.
        </p>
      </div>

      {/* PASSWORD RESET DRAWER */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div
            onClick={() => setDrawerOpen(false)}
            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
          />
          <div className="relative w-full max-w-md bg-[#121814] border-l border-[#ffffff1a] p-8 overflow-y-auto text-white shadow-2xl z-10 animate-rise">
            <div className="flex justify-between items-center">
              <div className="font-heading font-semibold text-[11px] tracking-[0.16em] text-[#5fd18a]">
                ACCOUNT RECOVERY
              </div>
              <button
                onClick={() => setDrawerOpen(false)}
                className="text-[#8a908c] hover:text-white text-2xl cursor-pointer bg-transparent border-none"
              >
                &times;
              </button>
            </div>

            {!resetSent ? (
              <div className="mt-6">
                <h2 className="font-heading font-bold text-2xl text-white">
                  Reset your password
                </h2>
                <p className="text-[13.5px] text-[#8a908c] mt-2 leading-relaxed">
                  Enter your registered email. We'll send a single-use, time-limited recovery link.
                </p>

                <div className="mt-6">
                  <label className="block text-[11.5px] font-semibold tracking-[0.1em] text-[#a7ada9] uppercase">
                    REGISTERED EMAIL
                  </label>
                  <input
                    type="email"
                    value={resetEmail}
                    onChange={(e) => setResetEmail(e.target.value)}
                    placeholder="proctor@agency.gov.ng"
                    className="w-full mt-2 bg-[#0d1210] text-[#F8F9FA] border border-[#ffffff26] rounded-[2px] p-3 text-[14px] focus:outline-none focus:border-[#5fd18a]"
                  />
                  <button
                    onClick={() => setResetSent(true)}
                    className="w-full mt-6 bg-[#1B7339] hover:bg-[#12562b] text-white font-semibold text-[14px] p-3.5 rounded-[2px] transition-colors cursor-pointer"
                  >
                    Send recovery link
                  </button>
                </div>
              </div>
            ) : (
              <div className="mt-12 text-center">
                <div className="w-14 h-14 rounded-full border border-[#1B7339] bg-[#1B73391a] text-[#5fd18a] flex items-center justify-center text-2xl mx-auto mb-4 font-bold">
                  &check;
                </div>
                <h2 className="font-heading font-bold text-xl text-white">
                  Recovery link sent
                </h2>
                <p className="text-[13.5px] text-[#8a908c] mt-2 leading-relaxed">
                  If <strong className="text-white">{resetEmail}</strong> matches a registered account, a time-limited recovery link has been dispatched.
                </p>
                <button
                  onClick={() => setDrawerOpen(false)}
                  className="mt-6 bg-[#1B7339] text-white font-semibold text-[13px] px-6 py-2.5 rounded-[2px] cursor-pointer"
                >
                  Done
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
