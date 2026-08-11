"use client";

import Link from "next/link";
import Image from "next/image";
import React, { useState, useEffect, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import {
  BASELINE_SLOTS,
  SUPPORTED_LANGUAGES,
  LanguageCode,
  TargetTrack,
  getAvailableLanguagesForSession,
  calculateValidityOverlay,
} from "@/lib/clinical/questionModules";
import { SJT_ITEMS, SJT_SET_B_ITEMS, SJT_DESK_ITEMS, SjtOptionKey } from "@/lib/clinical/sjtData";

type StepKey =
  | "PIN"
  | "IDENTITY"
  | "LANG"
  | "CONSENT"
  | "BASELINE"
  | "SJT"
  | "SURVEY"
  | "VOICE"
  | "SYNC"
  | "DONE"
  | "STATUS";

const STEPS: { key: StepKey; label: string }[] = [
  { key: "PIN", label: "OFF-01 PIN" },
  { key: "IDENTITY", label: "OFF-02 IDENTITY" },
  { key: "LANG", label: "OFF-03 LANG" },
  { key: "CONSENT", label: "OFF-04 CONSENT" },
  { key: "BASELINE", label: "OFF-05 BASELINE (20 SLOTS)" },
  { key: "SJT", label: "OFF-05.5 SJT (20 SCENARIOS)" },
  { key: "SURVEY", label: "OFF-06 FOCUS MODULES" },
  { key: "VOICE", label: "OFF-07 VOICE" },
  { key: "SYNC", label: "OFF-08 SYNC" },
  { key: "DONE", label: "OFF-09 DONE" },
  { key: "STATUS", label: "OFF-10 STATUS" },
];

const QUESTIONS = [
  { cat: "EMOTIONAL REGULATION", text: "I remain calm under sudden operational pressure." },
  { cat: "EMOTIONAL REGULATION", text: "Small setbacks on duty affect my mood for the rest of the day." },
  { cat: "SLEEP & RECOVERY", text: "I have slept well most nights over the past two weeks." },
  { cat: "INTERPERSONAL", text: "I find it easy to de-escalate a confrontation with the public." },
  { cat: "RISK APPRAISAL", text: "I am confident in my judgement when deciding to draw my weapon." },
];

const LIKERT_OPTIONS = [
  "Strongly Disagree",
  "Disagree",
  "Neutral",
  "Agree",
  "Strongly Agree",
];

const CONSENT_TEXTS = [
  "This assessment evaluates your psychological fitness for duty. It is a routine, recurring check — not a diagnosis of illness, and not a disciplinary process.",
  "You will complete a written questionnaire and a short recorded voice interview at this station. The whole session takes roughly 45–60 minutes.",
  "Your recordings and answers are encrypted the moment they are captured. They are accessible only to licensed psychiatrists and clinical evaluators bound by professional confidentiality.",
  "Your agency does NOT receive your raw answers, recordings, or any clinical notes. Your agency receives only a duty-status certificate stating whether you are fit, fit with monitoring, restricted, or unfit.",
  "If you are marked restricted or unfit, you have the right to request an independent second review within 14 days. This process exists to support you, not to penalise you.",
  "Under the Nigeria Data Protection Act (NDPA), your data is retained only as long as required for clinical governance and is never sold or shared for any commercial purpose.",
];

function StationContent() {
  const searchParams = useSearchParams();

  // Route Params (Dynamic from Proctor Auth choice)
  const stationNameParam = searchParams.get("stationName") || "Abuja Central Hub";
  const stationCodeParam = searchParams.get("stationId") ? searchParams.get("stationId")?.toUpperCase() : "STATION #14";
  const officerNameParam = searchParams.get("officerName") || "Insp. A. Bello";
  const officerRankParam = searchParams.get("officerRank") || "Inspector";
  const serviceNoParam = searchParams.get("serviceNo") || "NPF/AR/118432";
  const agencyParam = searchParams.get("agency") || "Nigeria Police Force";

  const [screen, setScreen] = useState<StepKey>("PIN");
  const rawTrackParam = searchParams.get("track");
  const [assignmentTrack, setAssignmentTrack] = useState<TargetTrack | null>(
    rawTrackParam === "DESK"
      ? "DESK"
      : rawTrackParam === "DUAL"
      ? "DUAL"
      : rawTrackParam === "FIELD"
      ? "FIELD"
      : "FIELD" // Default demo track FIELD (can be toggled to null to test UNSET block)
  );
  const [showTrackCorrectionModal, setShowTrackCorrectionModal] = useState(false);
  const [trackCorrectionNote, setTrackCorrectionNote] = useState("");
  const [trackCorrectionSent, setTrackCorrectionSent] = useState(false);

  // OFF-01 PIN State
  const [pin, setPin] = useState(["", "", "", "", "", ""]);
  const [pinVerified, setPinVerified] = useState(false);
  const [pinAttempts, setPinAttempts] = useState(0);
  const [pinError, setPinError] = useState("");
  const [stationLocked, setStationLocked] = useState(false);

  // OFF-02 Hardware State
  const [volume, setVolume] = useState(60);
  const [audioTested, setAudioTested] = useState(false);
  const [micTesting, setMicTesting] = useState(false);
  const [micTested, setMicTested] = useState(false);

  // OFF-00 Multilingual State
  const [selectedLang, setSelectedLang] = useState<LanguageCode>("en");
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);

  // OFF-03 Consent State
  const [consentScrolled, setConsentScrolled] = useState(false);
  const [ack, setAck] = useState(false);

  // OFF-04 Baseline 20-Slot State
  const [bIndex, setBIndex] = useState(0);
  const [baselineAnswers, setBaselineAnswers] = useState<Record<number, number>>({});
  const [baselineCompleted, setBaselineCompleted] = useState(false);
  const [scopeNarrowingError, setScopeNarrowingError] = useState(false);

  // OFF-05.5 Situational Judgment Module (SJT) State
  const [sjtSet, setSjtSet] = useState<"SET_A" | "SET_B" | "SET_D">("SET_A");
  const [sjtIndex, setSjtIndex] = useState(0);
  const [sjtAnswers, setSjtAnswers] = useState<Record<string, { optionKey: SjtOptionKey; timeTakenSeconds: number }>>({});
  const [sjtStartTime, setSjtStartTime] = useState<number>(Date.now());
  const [enlargedImage, setEnlargedImage] = useState<string | null>(null);

  const activeSjtSet = assignmentTrack === "DESK" ? "SET_D" : sjtSet;
  const currentSjtItems =
    activeSjtSet === "SET_D"
      ? SJT_DESK_ITEMS
      : activeSjtSet === "SET_B"
      ? SJT_SET_B_ITEMS
      : SJT_ITEMS;

  const setACompleted = Array.from({ length: 20 }).every((_, i) => sjtAnswers[`SET_A_${i}`] !== undefined);
  const setBCompleted = Array.from({ length: 20 }).every((_, i) => sjtAnswers[`SET_B_${i}`] !== undefined);
  const setDCompleted = Array.from({ length: 20 }).every((_, i) => sjtAnswers[`SET_D_${i}`] !== undefined);

  // OFF-05 Focus Module Survey State
  const [qIndex, setQIndex] = useState(0);
  const [surveyAnswers, setSurveyAnswers] = useState<Record<number, number>>({});

  // OFF-05 Voice State
  const [isRecording, setIsRecording] = useState(false);
  const [recSeconds, setRecSeconds] = useState(0);
  const [hasRecording, setHasRecording] = useState(false);

  // OFF-06 Sync State
  const [syncPct, setSyncPct] = useState(0);
  const [syncStep, setSyncStep] = useState(0);

  // OFF-07 Completion Countdown
  const [lockCountdown, setLockCountdown] = useState(15);

  // OFF-08 Mobile Status State
  const [certStatus, setCertStatus] = useState<"FIT" | "FIT_MONITORING" | "RESTRICTED" | "UNFIT">("FIT");
  const [modalOpen, setModalOpen] = useState(false);
  const [appealReason, setAppealReason] = useState("");

  // Voice recording timer
  useEffect(() => {
    let timer: NodeJS.Timeout;
    if (isRecording) {
      timer = setInterval(() => setRecSeconds((s) => s + 1), 1000);
    }
    return () => clearInterval(timer);
  }, [isRecording]);

  // Sync animation runner
  useEffect(() => {
    let syncInterval: NodeJS.Timeout;
    if (screen === "SYNC") {
      setSyncPct(0);
      setSyncStep(0);
      syncInterval = setInterval(() => {
        setSyncPct((pct) => {
          const nextPct = Math.min(100, pct + 5);
          setSyncStep(Math.floor(nextPct / 25));
          if (nextPct >= 100) {
            clearInterval(syncInterval);
            setTimeout(() => setScreen("DONE"), 800);
          }
          return nextPct;
        });
      }, 100);
    }
    return () => clearInterval(syncInterval);
  }, [screen]);

  // Done screen countdown
  useEffect(() => {
    let timer: NodeJS.Timeout;
    if (screen === "DONE" && lockCountdown > 0) {
      timer = setInterval(() => {
        setLockCountdown((c) => {
          if (c <= 1) {
            setScreen("PIN");
            return 15;
          }
          return c - 1;
        });
      }, 1000);
    }
    return () => clearInterval(timer);
  }, [screen, lockCountdown]);

  // PIN Handler
  const handlePinInput = (idx: number, val: string) => {
    const clean = val.replace(/\D/g, "").slice(-1);
    const nextPin = [...pin];
    nextPin[idx] = clean;
    setPin(nextPin);
    setPinError("");

    if (clean && idx < 5) {
      const nextBox = document.getElementById(`pin-box-${idx + 1}`);
      nextBox?.focus();
    }

    if (idx === 5 && clean) {
      const fullPin = nextPin.join("");
      if (fullPin === "481902") {
        setPinVerified(true);
        setScreen("IDENTITY");
      } else {
        const attempts = pinAttempts + 1;
        if (attempts >= 3) {
          setStationLocked(true);
        } else {
          setPinAttempts(attempts);
          setPinError(`Invalid PIN. ${3 - attempts} attempt(s) remaining. (Demo PIN: 481902)`);
          setPin(["", "", "", "", "", ""]);
          document.getElementById("pin-box-0")?.focus();
        }
      }
    }
  };

  const handleTestMic = () => {
    setMicTesting(true);
    setTimeout(() => {
      setMicTesting(false);
      setMicTested(true);
    }, 3000);
  };

  const handleConsentScroll = (e: React.UIEvent<HTMLDivElement>) => {
    const el = e.currentTarget;
    if (el.scrollTop + el.clientHeight >= el.scrollHeight - 10) {
      setConsentScrolled(true);
    }
  };

  return (
    <div className="min-h-screen bg-[#0d1210] text-[#F8F9FA] flex flex-col font-sans selection:bg-[#1B7339] selection:text-white">
      {/* DEMO STEP SWITCHER BAR */}
      <div className="bg-[#08100b] border-b border-[#ffffff14] px-5 py-2.5 flex items-center gap-3 flex-wrap sticky top-0 z-50">
        <span className="font-heading font-bold text-[11px] tracking-[0.16em] text-[#5fd18a]">
          OFFICER FLOW &bull; DEMO STEPS:
        </span>
        <div className="flex items-center gap-1.5 flex-wrap">
          {STEPS.map((s) => {
            // Step Completion Lock Rule: Officer cannot skip ahead unless preceding sections are completed
            const isUnlocked =
              s.key === "PIN" ||
              (s.key === "IDENTITY" && pinVerified) ||
              (s.key === "LANG" && pinVerified && audioTested && micTested) ||
              (s.key === "CONSENT" && pinVerified && audioTested && micTested) ||
              (s.key === "BASELINE" && pinVerified && audioTested && micTested && ack) ||
              (s.key === "SJT" && Object.keys(baselineAnswers).length >= 20) ||
              (s.key === "SURVEY" && setACompleted && setBCompleted) ||
              (s.key === "VOICE" && Object.keys(surveyAnswers).length > 0) ||
              (s.key === "SYNC" && hasRecording) ||
              (s.key === "DONE" && syncPct === 100) ||
              (s.key === "STATUS" && syncPct === 100);

            const isActive = screen === s.key;

            return (
              <button
                key={s.key}
                onClick={() => {
                  if (isUnlocked) setScreen(s.key);
                }}
                disabled={!isUnlocked}
                title={!isUnlocked ? "Complete preceding assessment sections to unlock" : undefined}
                className={`font-heading text-[11px] font-semibold tracking-[0.04em] px-2.5 py-1 rounded-[2px] transition-colors border ${
                  isActive
                    ? "bg-[#1B7339] text-white border-[#1B7339] cursor-default"
                    : isUnlocked
                    ? "bg-transparent text-[#cdd2ce] border-[#ffffff26] hover:border-white cursor-pointer"
                    : "bg-[#ffffff09] text-[#6a716c] border-[#ffffff0f] cursor-not-allowed opacity-50"
                }`}
              >
                {!isUnlocked && "🔒 "}
                {s.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* STATION HEADER CHROME */}
      {screen !== "STATUS" && (
        <div className="bg-[#08100b] border-b border-[#ffffff14] px-7 py-3 flex items-center justify-between gap-4 flex-wrap">
          <div className="flex items-center gap-3">
            <Image
              src="/ALETHIA.png"
              alt="Alethia Logo"
              width={26}
              height={26}
              className="h-6 w-auto object-contain shrink-0 rounded-[2px]"
            />
            <div className="font-heading font-bold text-[13px] tracking-[0.12em] text-white">
              {stationCodeParam} &mdash; {stationNameParam.toUpperCase()}
            </div>
          </div>

          {/* Multilingual & Track Selector starting right from OFF-01 PIN */}
          <div className="flex items-center gap-2 flex-wrap">
            {/* Assignment Track Indicator / Demo Switcher Pill */}
            <div className="flex items-center gap-1 bg-[#121814] border border-[#ffffff26] p-1 rounded-[3px]">
              <span className="text-[10px] font-heading font-semibold text-[#5fd18a] px-1.5 uppercase">Track:</span>
              <button
                type="button"
                onClick={() => setAssignmentTrack("FIELD")}
                className={`px-2 py-0.5 rounded-[2px] text-[10.5px] font-heading font-semibold transition-colors cursor-pointer ${
                  assignmentTrack === "FIELD" ? "bg-[#1B7339] text-white" : "text-[#8a908c] hover:text-white"
                }`}
              >
                FIELD
              </button>
              <button
                type="button"
                onClick={() => setAssignmentTrack("DESK")}
                className={`px-2 py-0.5 rounded-[2px] text-[10.5px] font-heading font-semibold transition-colors cursor-pointer ${
                  assignmentTrack === "DESK" ? "bg-[#2563eb] text-white" : "text-[#8a908c] hover:text-white"
                }`}
              >
                DESK
              </button>
              <button
                type="button"
                onClick={() => setAssignmentTrack("DUAL")}
                className={`px-2 py-0.5 rounded-[2px] text-[10.5px] font-heading font-semibold transition-colors cursor-pointer ${
                  assignmentTrack === "DUAL" ? "bg-[#d97706] text-white" : "text-[#8a908c] hover:text-white"
                }`}
              >
                DUAL
              </button>
              <button
                type="button"
                onClick={() => setAssignmentTrack(null)}
                className={`px-2 py-0.5 rounded-[2px] text-[10.5px] font-heading font-semibold transition-colors cursor-pointer ${
                  assignmentTrack === null ? "bg-[#b83a2f] text-white font-bold" : "text-[#8a908c] hover:text-white"
                }`}
              >
                UNSET (BLOCK)
              </button>
            </div>

            <div className="flex items-center gap-1 bg-[#121814] border border-[#ffffff26] p-1 rounded-[3px]">
              <span className="text-[10px] font-heading font-semibold text-[#5fd18a] px-1.5 uppercase">🌐 Language:</span>
              {SUPPORTED_LANGUAGES.map((l) => (
                <button
                  key={l.code}
                  onClick={() => setSelectedLang(l.code)}
                  className={`px-2 py-0.5 rounded-[2px] text-[10.5px] font-heading font-semibold transition-colors cursor-pointer ${
                    selectedLang === l.code
                      ? "bg-[#1B7339] text-white"
                      : "text-[#8a908c] hover:text-white hover:bg-white/5"
                  }`}
                >
                  {l.nativeName.split(" ")[0]}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-3 text-[11.5px] text-[#8a908c]">
              <span className="flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-[#5fd18a] animate-pulse" />
                Edge Node Active
              </span>
              <Link
                href="/"
                className="px-2.5 py-1 bg-transparent hover:bg-white/5 border border-[#ffffff26] text-[#F8F9FA] hover:text-white rounded-[2px] text-[11px] font-heading font-semibold transition-colors cursor-pointer"
              >
                Exit
              </Link>
            </div>
          </div>
        </div>
      )}

      <main className="flex-1 relative overflow-y-auto">
        {/* ============ TRACK UNSET HARD BLOCK ============ */}
        {assignmentTrack === null ? (
          <div className="min-h-[85vh] flex items-center justify-center p-6">
            <div className="max-w-[650px] w-full bg-[#121814] border-2 border-[#b83a2f88] rounded-[6px] p-8 text-center shadow-2xl relative">
              <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-[#b83a2f26] border border-[#b83a2f] text-[#e8897f] text-3xl mb-4 font-bold">
                ⛔
              </div>
              <h2 className="font-heading font-bold text-2xl text-white">
                STATION BLOCKED: ASSIGNMENT TRACK UNSET
              </h2>
              <p className="text-[14px] text-[#d6b0ac] leading-relaxed mt-3">
                Your official agency posting record does not currently specify an <strong>Assignment Track</strong> (Field, Desk, or Dual). Under Section 3 Clinical Governance Rules, psychological fitness evaluations cannot begin without an assigned operational post track.
              </p>
              
              <div className="mt-6 p-4 bg-[#0a0f0c] border border-[#ffffff1a] rounded-[4px] text-left text-[12.5px] text-[#8a908c] space-y-2">
                <div>• <strong>Officer Name:</strong> {officerNameParam}</div>
                <div>• <strong>Service Number:</strong> {serviceNoParam}</div>
                <div>• <strong>Agency:</strong> {agencyParam}</div>
                <div>• <strong>Assignment Track Status:</strong> <span className="text-[#e8897f] font-bold">UNASSIGNED (NULL)</span></div>
                <div className="pt-2 text-[11.5px] text-[#6c736e] border-t border-[#ffffff10]">
                  Evaluations cannot default silently to FIELD or DESK. Please contact your Agency Administrator to set your track before proceeding.
                </div>
              </div>

              <div className="mt-7 flex flex-col sm:flex-row gap-3 justify-center">
                <button
                  type="button"
                  onClick={() => alert(`Automated dispatch notification sent to ${agencyParam} Agency Administrator!`)}
                  className="bg-[#b83a2f] hover:bg-[#a12f25] text-white px-6 py-3 rounded-[3px] font-semibold text-[13px] cursor-pointer"
                >
                  📩 Dispatch Alert to Agency Admin
                </button>
                <button
                  type="button"
                  onClick={() => setAssignmentTrack("FIELD")}
                  className="bg-transparent border border-[#ffffff33] hover:border-[#5fd18a] text-[#5fd18a] hover:text-white px-5 py-3 rounded-[3px] text-[12.5px] font-medium cursor-pointer"
                >
                  (Demo Override: Assign FIELD Track)
                </button>
              </div>
            </div>
          </div>
        ) : (
          <>
            {/* ============ OFF-01: STATION ACTIVATION & PIN ============ */}
            {screen === "PIN" && (
          <div className="min-h-[80vh] flex items-center justify-center p-6 relative">
            <div className="max-w-md w-full text-center relative z-10">
              <div className="inline-flex items-center gap-2 border border-[#1B733955] bg-[#1B73391a] px-3.5 py-1.5 rounded-[2px] text-[11px] font-semibold tracking-[0.12em] text-[#5fd18a] font-heading">
                <span className="w-1.5 h-1.5 rounded-full bg-[#5fd18a]" />
                STATION LOCKED
              </div>

              <h1 className="font-heading font-bold text-3xl text-white mt-6">
                {selectedLang === "pcm"
                  ? "Enter Session PIN Code"
                  : selectedLang === "yo"
                  ? "Tẹ Nọmba PIN Rẹ Sílẹ̀"
                  : selectedLang === "ha"
                  ? "Shigar da Lambar PIN"
                  : selectedLang === "ig"
                  ? "Fanye Nọmba PIN Gị"
                  : "Enter Session PIN"}
              </h1>
              <p className="text-[14px] text-[#8a908c] mt-2.5 leading-relaxed">
                {selectedLang === "pcm"
                  ? "Your proctor don give you 6-digit PIN to start dis evaluation."
                  : selectedLang === "yo"
                  ? "Ọ̀gá agbábọ́ rẹ ti fun ọ ni nọmba PIN oní-nọmba 6 láti bẹ̀rẹ̀ àyẹ̀wò yìí."
                  : selectedLang === "ha"
                  ? "Mai gudanarwa ya ba ka lambar PIN ta siffofi 6 don fara wannan binciken."
                  : selectedLang === "ig"
                  ? "Onye na-elekọta gị enyela gị nọmba PIN nke ọnụọgụ 6 iji malite nyocha a."
                  : "Your proctor has issued a 6-digit PIN to authorize this assessment."}
              </p>

              {/* Tiny Arrow Guidance Banner for OFF-01 */}
              <div className="mt-5 p-3 bg-[#1B733919] border border-[#1B733955] rounded-[3px] text-[12.5px] text-[#5fd18a] font-medium flex items-center justify-center gap-2">
                <span>👇 <strong>STEP 1 INSTRUCTION:</strong> Type your 6-digit PIN in the boxes below to unlock ➔</span>
              </div>

              {stationLocked && (
                <div className="mt-5 border border-[#b83a2f66] bg-[#b83a2f1a] p-4 rounded-[3px] text-left">
                  <div className="font-heading font-semibold text-[14px] text-[#e8897f]">
                    Station Locked
                  </div>
                  <p className="text-[12.5px] text-[#c6a09b] mt-1">
                    Three failed attempts. Please call your proctor to reset this station.
                  </p>
                </div>
              )}

              <div className="flex gap-2.5 justify-center mt-6">
                {pin.map((digit, idx) => (
                  <input
                    key={idx}
                    id={`pin-box-${idx}`}
                    type="text"
                    disabled={stationLocked}
                    maxLength={1}
                    value={digit}
                    onChange={(e) => handlePinInput(idx, e.target.value)}
                    className="w-12 h-16 text-center bg-[#121814] text-white border border-[#ffffff26] rounded-[3px] font-heading font-bold text-2xl focus:outline-none focus:border-[#5fd18a]"
                  />
                ))}
              </div>

              {pinError && (
                <div className="mt-4 text-[13px] text-[#e8897f]">{pinError}</div>
              )}

              <div className="mt-7">
                <button
                  type="button"
                  onClick={() => alert("Proctor notified! Assistance is on the way.")}
                  className="bg-transparent border border-[#ffffff26] text-[#cdd2ce] hover:text-white px-5 py-3 rounded-[2px] text-[13px] font-semibold cursor-pointer"
                >
                  Call Proctor for Assistance
                </button>
              </div>

              <p className="text-[11.5px] text-[#5c635e] mt-5">
                Attempts: {pinAttempts} / 3 &middot; verify-pin via center edge node (Demo PIN: <strong>481902</strong>)
              </p>
            </div>
          </div>
        )}

        {/* ============ OFF-02: IDENTITY & HARDWARE ============ */}
        {screen === "IDENTITY" && (
          <div className="max-w-[900px] mx-auto px-6 py-10 lg:py-14">
            <div className="text-[11px] font-semibold tracking-[0.16em] text-[#5fd18a] uppercase font-heading">
              STEP 1 OF 6 &middot; IDENTITY CONFIRMATION &amp; HARDWARE VERIFICATION
            </div>
            <h1 className="font-heading font-bold text-3xl text-white mt-2">
              Confirm your identity &amp; record voice verification
            </h1>

            {/* Tiny Arrow Guidance Banner for OFF-02 */}
            <div className="mt-5 p-3.5 bg-[#1B733919] border border-[#1B733955] rounded-[3px] text-[13px] text-[#5fd18a] font-medium flex items-center justify-between flex-wrap gap-2">
              <span>👇 <strong>STEP 2 INSTRUCTION:</strong> Verify your rank &amp; service details on the left, test headset audio and record your spoken voice verification on the right ➔</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-6 mt-6">
              {/* Left: Officer Details */}
              <div className="md:col-span-5 bg-[#121814] border border-[#ffffff1a] rounded-[4px] p-6">
                <div className="w-full aspect-square rounded-[3px] bg-gradient-to-br from-[#1a211c] to-[#151b17] border border-[#ffffff14] flex items-center justify-center text-[11px] font-heading text-[#5c635e] tracking-widest">
                  [ CANDIDATE PHOTO ]
                </div>
                <div className="mt-5 space-y-3.5">
                  <div>
                    <div className="text-[10.5px] tracking-[0.1em] text-[#8a908c]">
                      FULL NAME
                    </div>
                    <div className="font-heading font-semibold text-[17px] text-white mt-0.5">
                      {officerNameParam}
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <div className="text-[10.5px] tracking-[0.1em] text-[#8a908c]">
                        RANK
                      </div>
                      <div className="font-heading font-semibold text-[15px] text-white mt-0.5">
                        {officerRankParam}
                      </div>
                    </div>
                    <div>
                      <div className="text-[10.5px] tracking-[0.1em] text-[#8a908c]">
                        SERVICE NO.
                      </div>
                      <div className="font-heading font-semibold text-[15px] text-white mt-0.5">
                        {serviceNoParam}
                      </div>
                    </div>
                  </div>
                  <div>
                    <div className="text-[10.5px] tracking-[0.1em] text-[#8a908c]">
                      AGENCY
                    </div>
                    <div className="font-heading font-semibold text-[15px] text-white mt-0.5">
                      {agencyParam}
                    </div>
                  </div>

                  {/* Read-Only Assignment Track Display & Flag Correction */}
                  <div className="mt-4 p-3 bg-[#17201a] border border-[#ffffff1a] rounded-[4px]">
                    <div className="text-[10px] tracking-[0.12em] text-[#8a908c] uppercase font-heading font-semibold">
                      ASSIGNMENT TRACK (POSTING RECORD)
                    </div>
                    <div className="flex items-center justify-between mt-1.5 flex-wrap gap-2">
                      <span className={`px-2.5 py-1 text-[11px] font-bold tracking-wider rounded-[2px] uppercase ${
                        assignmentTrack === "FIELD" ? "bg-[#1B7339] text-white" :
                        assignmentTrack === "DESK" ? "bg-[#2563eb] text-white" :
                        "bg-[#d97706] text-white"
                      }`}>
                        {assignmentTrack === "FIELD" ? "🛡️ FIELD DUTY TRACK" : assignmentTrack === "DESK" ? "🏢 DESK & CUSTODY TRACK" : "🔄 DUAL ROTATIONAL TRACK"}
                      </span>
                      <button
                        type="button"
                        onClick={() => setShowTrackCorrectionModal(true)}
                        className="text-[11.5px] text-[#5fd18a] hover:underline bg-transparent border-0 cursor-pointer font-medium"
                      >
                        Flag Track as Incorrect ➔
                      </button>
                    </div>
                    <p className="text-[10.5px] text-[#6c736e] mt-1.5 italic">
                      Track is set by Agency Admin from official posting records. Cannot be self-edited during intake.
                    </p>
                  </div>
                </div>
              </div>

              {/* Right: Hardware & Voice Identity Checks */}
              <div className="md:col-span-7 flex flex-col gap-4">
                {/* Headset Audio Check */}
                <div
                  className={`bg-[#121814] border rounded-[4px] p-6 transition-colors ${
                    audioTested ? "border-[#1B733966]" : "border-[#ffffff1a]"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-heading font-semibold text-[16px] text-white">
                      1. Headset Audio Check {audioTested && "✓"}
                    </span>
                    <span className="text-[11px] text-[#8a908c]">Headset sound</span>
                  </div>
                  <div className="flex items-center gap-4 mt-4">
                    <button
                      onClick={() => setAudioTested(true)}
                      className="bg-[#1B7339] hover:bg-[#12562b] text-white px-4.5 py-2.5 rounded-[2px] font-semibold text-[13px] cursor-pointer flex items-center gap-2"
                    >
                      <span>►</span> Play Test Sound
                    </button>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={volume}
                      onChange={(e) => setVolume(+e.target.value)}
                      className="flex-1 accent-[#1B7339]"
                    />
                    <span className="font-heading text-[13px] text-[#cdd2ce] w-10 text-right">
                      {volume}%
                    </span>
                  </div>
                </div>

                {/* Voice Identity Verification & Microphone Recording */}
                <div
                  className={`bg-[#121814] border rounded-[4px] p-6 transition-colors ${
                    micTested ? "border-[#1B733966]" : "border-[#ffffff1a]"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-heading font-semibold text-[16px] text-white">
                      2. Spoken Voice Verification {micTested && "✓"}
                    </span>
                    <span className="text-[11px] text-[#8a908c]">Recorded for Evaluator</span>
                  </div>

                  {/* Voice Verification Prompt Box */}
                  <div className="mt-3 p-3.5 bg-[#0d1210] border border-[#ffffff1f] rounded-[3px] text-[13px] text-white font-medium leading-relaxed">
                    <span className="text-[#5fd18a] font-bold block mb-1 font-heading text-[10.5px] uppercase tracking-wider">
                      🗣️ Spoken Voice Prompt:
                    </span>
                    "My name is <strong className="text-[#5fd18a]">{officerNameParam}</strong> ({officerRankParam}), Service No. <strong className="text-[#5fd18a]">{serviceNoParam}</strong> with the <strong>{agencyParam}</strong>."
                  </div>

                  {/* Audio Wave Visualizer */}
                  <div className="h-12 mt-3.5 flex items-center gap-1 px-1 bg-[#0d1210] border border-[#ffffff14] rounded-[2px]">
                    {Array.from({ length: 40 }).map((_, i) => (
                      <span
                        key={i}
                        className={`flex-1 h-full rounded-[1px] transition-all ${
                          micTesting ? "bg-[#5fd18a] animate-pulse" : micTested ? "bg-[#1B7339] h-[50%]" : "bg-[#2a332c] h-[20%]"
                        }`}
                      />
                    ))}
                  </div>

                  <div className="flex flex-col gap-2 mt-3.5">
                    <button
                      onClick={handleTestMic}
                      className={`w-full p-3 rounded-[2px] font-semibold text-[13px] cursor-pointer border transition-colors ${
                        micTesting
                          ? "bg-[#1B7339] text-white border-[#1B7339]"
                          : micTested
                          ? "bg-[#1B733919] text-[#5fd18a] border-[#1B733955]"
                          : "bg-[#1B7339] text-white border-[#1B7339]"
                      }`}
                    >
                      {micTesting
                        ? "🎙️ Recording... Speak your name & service number now!"
                        : micTested
                        ? "✓ Voice Identity Recording Captured — Re-record"
                        : "🔴 Tap to Record Voice Identity Prompt"}
                    </button>

                    {micTested && (
                      <button
                        onClick={() => alert("Playing back your recorded voice identity prompt...")}
                        className="w-full py-2 bg-transparent hover:bg-white/5 border border-[#ffffff26] text-[#cdd2ce] rounded-[2px] font-semibold text-[12px] cursor-pointer flex items-center justify-center gap-2"
                      >
                        <span>►</span> Play Back Voice Identity Sample
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap gap-4 mt-7">
              <button
                onClick={() => {
                  if (audioTested && micTested) setScreen("LANG");
                }}
                disabled={!(audioTested && micTested)}
                className={`px-7 py-3.5 rounded-[2px] font-semibold text-[15px] transition-colors ${
                  audioTested && micTested
                    ? "bg-[#1B7339] text-white cursor-pointer hover:bg-[#12562b]"
                    : "bg-[#ffffff1a] text-[#8a908c] cursor-not-allowed"
                }`}
              >
                Identity Correct &amp; Voice Recording Verified &mdash; Proceed &rarr;
              </button>
              <button
                onClick={() => alert("Proctor notified of identity error.")}
                className="bg-transparent border border-[#ffffff26] text-[#cdd2ce] px-6 py-3.5 rounded-[2px] font-semibold text-[14px] cursor-pointer"
              >
                Report Incorrect Details
              </button>
            </div>
          </div>
        )}

        {/* ============ OFF-00: LANGUAGE SELECTION & HARD GATE ============ */}
        {screen === "LANG" && (
          <div className="max-w-[820px] mx-auto px-6 py-10 lg:py-14">
            <div className="text-[11px] font-semibold tracking-[0.16em] text-[#5fd18a] uppercase font-heading">
              STEP 2 OF 7 &middot; LANGUAGE SELECTION &amp; CLINICAL HARD GATE
            </div>
            <h1 className="font-heading font-bold text-3xl text-white mt-2">
              Select Assessment Language
            </h1>
            <p className="text-[14px] text-[#8a908c] mt-2">
              Choose your preferred language for the written questionnaire and consent documentation. Unapproved translations are gated behind clinical partner sign-off.
            </p>

            {/* Tiny Arrow Guidance Banner for OFF-03 */}
            <div className="mt-5 p-3.5 bg-[#1B733919] border border-[#1B733955] rounded-[3px] text-[13px] text-[#5fd18a] font-medium flex items-center justify-between flex-wrap gap-2">
              <span>👇 <strong>STEP 3 INSTRUCTION:</strong> Tap your preferred language card below to set your questionnaire language ➔</span>
            </div>

            {/* Language Selection Grid */}
            <div className="mt-6 space-y-3.5">
              {(() => {
                const availability = getAvailableLanguagesForSession();
                return SUPPORTED_LANGUAGES.map((lang) => {
                  const isAvail = availability[lang.code]?.available;
                  const isSelected = selectedLang === lang.code;

                  return (
                    <div
                      key={lang.code}
                      onClick={() => {
                        if (isAvail) setSelectedLang(lang.code);
                      }}
                      className={`p-5 rounded-[4px] border transition-all ${
                        isAvail
                          ? isSelected
                            ? "bg-[#1B73391f] border-[#1B7339] text-white cursor-pointer"
                            : "bg-[#121814] border-[#ffffff1a] text-white hover:border-[#ffffff44] cursor-pointer"
                          : "bg-[#12181470] border-[#ffffff0f] text-[#6a716c] cursor-not-allowed opacity-75"
                      }`}
                    >
                      <div className="flex items-center justify-between flex-wrap gap-2">
                        <div className="flex items-center gap-3">
                          <span className="text-2xl">{lang.flagEmoji}</span>
                          <div>
                            <div className="font-heading font-bold text-[16px] text-white flex items-center gap-2">
                              <span>{lang.nativeName}</span>
                              <span className="text-[12.5px] font-normal text-[#8a908c]">({lang.englishName})</span>
                            </div>
                            <div className="text-[12px] text-[#8a908c] mt-0.5 font-mono">
                              Script: {lang.scriptLabel}
                            </div>
                          </div>
                        </div>

                        <div>
                          {isAvail ? (
                            <span className="text-[11px] font-bold px-2.5 py-1 bg-[#1B73392f] text-[#5fd18a] border border-[#1B733955] rounded-[2px] font-heading uppercase">
                              CLINICALLY APPROVED
                            </span>
                          ) : (
                            <span className="text-[11px] font-bold px-2.5 py-1 bg-[#b8791f2f] text-[#b8791f] border border-[#b8791f55] rounded-[2px] font-heading uppercase">
                              VALIDATION PENDING (LOCKED)
                            </span>
                          )}
                        </div>
                      </div>

                      {!isAvail && (
                        <div className="mt-3 p-3 bg-[#0d1210] border border-[#ffffff0f] rounded-[3px] text-[12px] text-[#8a908c] leading-relaxed">
                          <strong className="text-[#b8791f]">Hard Gate Enforcement (Section 3):</strong> {availability[lang.code]?.reason}
                        </div>
                      )}
                    </div>
                  );
                });
              })()}
            </div>

            <div className="flex gap-4 mt-8">
              <button
                onClick={() => setScreen("CONSENT")}
                className="bg-[#1B7339] hover:bg-[#12562b] text-white px-8 py-3.5 rounded-[2px] font-semibold text-[15px] transition-colors cursor-pointer"
              >
                Proceed to Consent in {SUPPORTED_LANGUAGES.find((l) => l.code === selectedLang)?.nativeName || "English"} &rarr;
              </button>
              <button
                onClick={() => setScreen("IDENTITY")}
                className="bg-transparent border border-[#ffffff26] text-[#cdd2ce] px-6 py-3.5 rounded-[2px] font-semibold text-[14px] cursor-pointer"
              >
                &larr; Back to Hardware Test
              </button>
            </div>
          </div>
        )}

        {/* ============ OFF-04: INFORMED CONSENT ============ */}
        {screen === "CONSENT" && (
          <div className="max-w-[820px] mx-auto px-6 py-10 lg:py-14">
            <div className="text-[11px] font-semibold tracking-[0.16em] text-[#5fd18a] uppercase font-heading">
              STEP 2 OF 6 &middot; INFORMED CONSENT
            </div>
            <h1 className="font-heading font-bold text-3xl text-white mt-2">
              Before you begin
            </h1>
            <p className="text-[14px] text-[#8a908c] mt-2">
              Please read to the end. This evaluation is conducted under the Nigeria Data Protection Act (NDPA).
            </p>

            {/* Tiny Arrow Guidance Banner for OFF-04 */}
            <div className="mt-5 p-3.5 bg-[#1B733919] border border-[#1B733955] rounded-[3px] text-[13px] text-[#5fd18a] font-medium flex items-center justify-between flex-wrap gap-2">
              <span>👇 <strong>STEP 4 INSTRUCTION:</strong> Scroll through the consent box below, check the agreement box, and tap 'Accept &amp; Begin' ➔</span>
            </div>

            <div
              onScroll={handleConsentScroll}
              className="mt-6 h-[280px] overflow-y-auto bg-[#121814] border border-[#ffffff1a] rounded-[4px] p-7 text-[14px] leading-relaxed text-[#cdd2ce] space-y-4"
            >
              {CONSENT_TEXTS.map((t, idx) => (
                <p key={idx}>{t}</p>
              ))}
              <div className="border-t border-[#ffffff14] pt-2 text-[12.5px] text-[#8a908c]">
                &mdash; End of consent terms &mdash;
              </div>
            </div>

            <label className="flex items-start gap-3 mt-6 cursor-pointer text-[14px] text-[#F8F9FA]">
              <input
                type="checkbox"
                disabled={!consentScrolled}
                checked={ack}
                onChange={(e) => setAck(e.target.checked)}
                className="accent-[#1B7339] w-5 h-5 rounded-[2px] mt-0.5 cursor-pointer"
              />
              <span>
                I have read, understood, and consent to undergo this evaluation.{" "}
                {!consentScrolled && "(Scroll to bottom to enable)"}
              </span>
            </label>

            <div className="flex gap-4 mt-7">
              <button
                onClick={() => {
                  if (consentScrolled && ack) setScreen("BASELINE");
                }}
                disabled={!(consentScrolled && ack)}
                className={`px-7 py-3.5 rounded-[2px] font-semibold text-[15px] transition-colors ${
                  consentScrolled && ack
                    ? "bg-[#1B7339] text-white cursor-pointer hover:bg-[#12562b]"
                    : "bg-[#ffffff1a] text-[#8a908c] cursor-not-allowed"
                }`}
              >
                Accept &amp; Begin Assessment
              </button>
              <button
                onClick={() => setScreen("PIN")}
                className="bg-transparent border border-[#ffffff26] text-[#cdd2ce] px-6 py-3.5 rounded-[2px] font-semibold text-[14px] cursor-pointer"
              >
                Decline Evaluation
              </button>
            </div>
          </div>
        )}

        {/* ============ OFF-04: BASELINE FITNESS SCREENING (20 SLOTS) ============ */}
        {screen === "BASELINE" && (
          <div className="max-w-[780px] mx-auto px-6 py-10 lg:py-14">
            <div className="flex justify-between items-center text-[12px] text-[#8a908c]">
              <span className="font-heading font-semibold tracking-[0.06em] text-[#5fd18a] uppercase">
                {BASELINE_SLOTS[bIndex].domainLabel}
              </span>
              <span>Baseline Slot {bIndex + 1} of 20</span>
            </div>

            <div className="flex items-center gap-3 mt-3">
              <div className="flex-1 h-1.5 bg-[#ffffff14] rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#5fd18a] transition-all duration-300"
                  style={{ width: `${((bIndex + 1) / 20) * 100}%` }}
                />
              </div>
              <span className="font-heading font-semibold text-[13px] text-[#cdd2ce]">
                SLOT {bIndex + 1} / 20
              </span>
            </div>

            <div className="bg-[#121814] border border-[#ffffff1a] rounded-[4px] p-8 sm:p-10 mt-7">
              <div className="flex items-center justify-between">
                <div className="text-[11px] tracking-[0.14em] text-[#8a908c] font-heading uppercase">
                  FIXED BASELINE SLOT #{BASELINE_SLOTS[bIndex].slotNumber} &middot; {BASELINE_SLOTS[bIndex].domainTag}
                </div>
                <span className="text-[10.5px] px-2.5 py-1 bg-[#1B73391f] border border-[#1B733955] text-[#5fd18a] rounded-[2px] font-semibold font-heading uppercase">
                  Format: {BASELINE_SLOTS[bIndex].itemFormat}
                </span>
              </div>

              <div className="font-heading font-semibold text-xl sm:text-[22px] leading-relaxed mt-4 text-white">
                {BASELINE_SLOTS[bIndex].variants[selectedLang]?.text || BASELINE_SLOTS[bIndex].itemContent}
              </div>

              <div className="mt-3">
                <button
                  onClick={() => {
                    setIsPlayingAudio(true);
                    setTimeout(() => setIsPlayingAudio(false), 3200);
                  }}
                  className="inline-flex items-center gap-2 px-3 py-1.5 rounded-[2px] bg-[#1B73391a] border border-[#1B733955] text-[#5fd18a] text-[12px] font-semibold cursor-pointer hover:bg-[#1B733933] transition-colors"
                >
                  <span>{isPlayingAudio ? "🔊 Playing Clinician-Approved Audio..." : "🔊 Play Audio Recording (Clinician Approved)"}</span>
                </button>
              </div>

              {/* Response Options */}
              <div className="flex flex-col gap-2.5 mt-8">
                {(BASELINE_SLOTS[bIndex].itemFormat === "TRUE_FALSE"
                  ? (selectedLang === "pcm"
                      ? ["True", "False"]
                      : selectedLang === "yo"
                      ? ["Òótọ́", "Èké"]
                      : selectedLang === "ha"
                      ? ["Gaskiya", "Karya"]
                      : selectedLang === "ig"
                      ? ["Eziokwu", "Asị"]
                      : ["True", "False"])
                  : BASELINE_SLOTS[bIndex].itemFormat === "THREE_POINT_LIKERT"
                  ? (selectedLang === "pcm"
                      ? ["Yes", "No", "Sometimes"]
                      : selectedLang === "yo"
                      ? ["Bẹ́ẹ̀ ni", "Bẹ́ẹ̀ kọ́", "Nígbà míràn"]
                      : selectedLang === "ha"
                      ? ["E-e", "A'a", "Wani lokaci"]
                      : selectedLang === "ig"
                      ? ["Ee", "Mba", "Mgbe ụfọdụ"]
                      : ["Yes", "No", "Sometimes"])
                  : ["Strongly Disagree", "Disagree", "Neutral", "Agree", "Strongly Agree"]
                ).map((opt, idx) => {
                  const selected = baselineAnswers[bIndex] === idx;
                  return (
                    <button
                      key={idx}
                      onClick={() => setBaselineAnswers({ ...baselineAnswers, [bIndex]: idx })}
                      className={`flex items-center gap-4 text-left p-4 rounded-[3px] cursor-pointer border transition-colors ${
                        selected
                          ? "bg-[#1B73391f] border-[#1B7339] text-white"
                          : "bg-transparent border-[#ffffff1a] text-[#cdd2ce] hover:border-white"
                      }`}
                    >
                      <span
                        className={`w-6 h-6 rounded-[3px] flex items-center justify-center font-heading font-bold text-[13px] border ${
                          selected
                            ? "bg-[#1B7339] border-[#1B7339] text-white"
                            : "bg-[#0d1210] border-[#ffffff26] text-[#8a908c]"
                        }`}
                      >
                        {BASELINE_SLOTS[bIndex].itemFormat === "TRUE_FALSE"
                          ? idx === 0 ? "T" : "F"
                          : idx + 1}
                      </span>
                      <span className="text-[15px] font-medium">{opt}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex justify-between items-center mt-6">
              <button
                onClick={() => setBIndex(Math.max(0, bIndex - 1))}
                disabled={bIndex === 0}
                className={`px-5 py-3 border border-[#ffffff26] rounded-[2px] text-[14px] font-semibold ${
                  bIndex === 0 ? "opacity-30 cursor-not-allowed text-[#8a908c]" : "text-white cursor-pointer hover:bg-white/5"
                }`}
              >
                &larr; Previous Slot
              </button>

              {bIndex < 19 ? (
                <button
                  onClick={() => {
                    if (baselineAnswers[bIndex] !== undefined) setBIndex(bIndex + 1);
                  }}
                  disabled={baselineAnswers[bIndex] === undefined}
                  className={`px-7 py-3 rounded-[2px] font-semibold text-[14px] transition-colors ${
                    baselineAnswers[bIndex] !== undefined
                      ? "bg-[#1B7339] text-white cursor-pointer hover:bg-[#12562b]"
                      : "bg-[#ffffff1a] text-[#8a908c] cursor-not-allowed"
                  }`}
                >
                  Next Baseline Slot &rarr;
                </button>
              ) : (
                <button
                  onClick={() => {
                    if (Object.keys(baselineAnswers).length >= 20) {
                      setBaselineCompleted(true);
                      setScreen("SJT");
                      setSjtStartTime(Date.now());
                    }
                  }}
                  disabled={Object.keys(baselineAnswers).length < 20}
                  className={`px-7 py-3 rounded-[2px] font-semibold text-[14px] transition-colors ${
                    Object.keys(baselineAnswers).length >= 20
                      ? "bg-[#1B7339] text-white cursor-pointer hover:bg-[#12562b]"
                      : "bg-[#ffffff1a] text-[#8a908c] cursor-not-allowed"
                  }`}
                >
                  Complete Baseline &amp; Proceed to Situational Judgment (SJT) &rarr;
                </button>
              )}
            </div>
          </div>
        )}

        {/* ============ OFF-05.5: SITUATIONAL JUDGMENT MODULE (SJT) ============ */}
        {screen === "SJT" && (
          <div className="max-w-[860px] mx-auto px-6 py-10 lg:py-12">
            {/* Image Enlarge Modal */}
            {enlargedImage && (
              <div
                className="fixed inset-0 z-50 bg-black/90 backdrop-blur-md flex items-center justify-center p-4 cursor-zoom-out"
                onClick={() => setEnlargedImage(null)}
              >
                <div className="relative max-w-4xl w-full max-h-[90vh]">
                  <img
                    src={enlargedImage}
                    alt="Enlarged Scenario View"
                    className="w-full h-auto max-h-[85vh] object-contain rounded-[4px] border border-[#ffffff33]"
                  />
                  <div className="text-center text-[12px] text-[#8a908c] mt-3 font-heading">
                    Tap anywhere to close high-resolution image view
                  </div>
                </div>
              </div>
            )}

            {/* SJT Module Set Switcher (Set A Crisis vs Set B Routine Conduct) */}
            <div className="mb-5 flex items-center gap-2 p-1.5 bg-[#121814] border border-[#ffffff1a] rounded-[4px]">
              <button
                onClick={() => {
                  setSjtSet("SET_A");
                  setSjtIndex(0);
                  setSjtStartTime(Date.now());
                }}
                className={`flex-1 py-2 text-[12.5px] font-heading font-semibold rounded-[2px] transition-colors cursor-pointer ${
                  sjtSet === "SET_A"
                    ? "bg-[#1B7339] text-white"
                    : "bg-transparent text-[#8a908c] hover:text-white"
                }`}
              >
                Set A: Crisis Judgment (Scenarios 1-20) {setACompleted && "✓"}
              </button>
              <button
                onClick={() => {
                  if (setACompleted) {
                    setSjtSet("SET_B");
                    setSjtIndex(0);
                    setSjtStartTime(Date.now());
                  }
                }}
                disabled={!setACompleted}
                title={!setACompleted ? "Complete all 20 scenarios of Set A to unlock Set B" : undefined}
                className={`flex-1 py-2 text-[12.5px] font-heading font-semibold rounded-[2px] transition-colors ${
                  sjtSet === "SET_B"
                    ? "bg-[#1B7339] text-white cursor-pointer"
                    : setACompleted
                    ? "bg-transparent text-[#8a908c] hover:text-white cursor-pointer"
                    : "bg-[#ffffff08] text-[#5a605c] cursor-not-allowed border border-[#ffffff0f]"
                }`}
              >
                {!setACompleted && "🔒 "}Set B: Routine Conduct (Scenarios B1-B20) {setBCompleted && "✓"}
              </button>
            </div>

            {/* Header & Progress */}
            {(() => {
              const currentAnswerKey = `${sjtSet}_${sjtIndex}`;
              const currentAnswer = sjtAnswers[currentAnswerKey];
              const globalNum = sjtSet === "SET_A" ? sjtIndex + 1 : 20 + sjtIndex + 1;

              return (
                <>
                  <div className="flex items-center justify-between flex-wrap gap-2 text-[12px] text-[#8a908c]">
                    <span className="font-heading font-semibold tracking-[0.06em] text-[#5fd18a] uppercase">
                      {currentSjtItems[sjtIndex].domainLabel}
                    </span>
                    <span>
                      Total Progress: Scenario {globalNum} of 40 (Module {sjtSet === "SET_A" ? "1: Crisis" : "2: Routine"} {sjtIndex + 1}/20)
                    </span>
                  </div>

                  <div className="flex items-center gap-3 mt-3">
                    <div className="flex-1 h-1.5 bg-[#ffffff14] rounded-full overflow-hidden">
                      <div
                        className="h-full bg-[#5fd18a] transition-all duration-300"
                        style={{ width: `${(globalNum / 40) * 100}%` }}
                      />
                    </div>
                    <span className="font-heading font-semibold text-[13px] text-[#cdd2ce]">
                      SCENARIO {globalNum} / 40
                    </span>
                  </div>

                  {/* Scenario Card */}
                  <div className="bg-[#121814] border border-[#ffffff1a] rounded-[4px] p-6 sm:p-8 mt-6">
                    <div className="flex items-center justify-between flex-wrap gap-2 mb-4">
                      <div className="text-[11px] tracking-[0.14em] text-[#8a908c] font-heading uppercase">
                        MODULE {sjtSet === "SET_A" ? "SET A (CRISIS)" : "SET B (ROUTINE)"} &middot; ITEM #{currentSjtItems[sjtIndex].itemNumber} &middot; {currentSjtItems[sjtIndex].domainTag}
                      </div>
                      <span className="text-[10.5px] px-2.5 py-1 bg-[#1B73391f] border border-[#1B733955] text-[#5fd18a] rounded-[2px] font-semibold font-heading uppercase">
                        Language: {SUPPORTED_LANGUAGES.find((l) => l.code === selectedLang)?.nativeName || "English"}
                      </span>
                    </div>

                    {/* Scenario Image Display */}
                    <div className="relative group rounded-[4px] overflow-hidden border border-[#ffffff1f] bg-black">
                      <img
                        src={currentSjtItems[sjtIndex].imageAssetPath}
                        alt={currentSjtItems[sjtIndex].imageAltText[selectedLang] || currentSjtItems[sjtIndex].imageAltText.en}
                        className="w-full h-56 sm:h-72 object-cover transition-transform duration-300 group-hover:scale-[1.01]"
                      />
                      <button
                        onClick={() => setEnlargedImage(currentSjtItems[sjtIndex].imageAssetPath)}
                        className="absolute bottom-3 right-3 bg-[#0d1210ee] hover:bg-[#1B7339] border border-[#ffffff33] text-white px-3 py-1.5 rounded-[2px] text-[12px] font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
                      >
                        <span>🔍 Tap to Enlarge</span>
                      </button>
                    </div>

                    {/* Scenario Text */}
                    <div className="font-heading font-bold text-lg sm:text-xl leading-relaxed mt-6 text-white">
                      {currentSjtItems[sjtIndex].title[selectedLang] || currentSjtItems[sjtIndex].title.en}
                    </div>
                    <p className="text-[15px] sm:text-[16px] text-[#cdd2ce] mt-2 leading-relaxed">
                      {currentSjtItems[sjtIndex].scenarioText[selectedLang] || currentSjtItems[sjtIndex].scenarioText.en}
                    </p>

                    {/* 4 Options A, B, C, D */}
                    <div className="flex flex-col gap-3 mt-6">
                      {currentSjtItems[sjtIndex].options.map((opt) => {
                        const isSelected = currentAnswer?.optionKey === opt.key;
                        return (
                          <button
                            key={opt.key}
                            onClick={() => {
                              const elapsed = Math.max(1, Math.round((Date.now() - sjtStartTime) / 1000));
                              setSjtAnswers({
                                ...sjtAnswers,
                                [currentAnswerKey]: { optionKey: opt.key, timeTakenSeconds: elapsed },
                              });
                            }}
                            className={`flex items-start gap-4 text-left p-4.5 rounded-[3px] cursor-pointer border transition-colors ${
                              isSelected
                                ? "bg-[#1B73391f] border-[#1B7339] text-white"
                                : "bg-[#0d1210] border-[#ffffff1a] text-[#cdd2ce] hover:border-white"
                            }`}
                          >
                            <span
                              className={`w-7 h-7 shrink-0 rounded-[3px] flex items-center justify-center font-heading font-bold text-[14px] border ${
                                isSelected
                                  ? "bg-[#1B7339] border-[#1B7339] text-white"
                                  : "bg-[#121814] border-[#ffffff26] text-[#8a908c]"
                              }`}
                            >
                              {opt.key}
                            </span>
                            <span className="text-[14.5px] sm:text-[15px] font-medium leading-relaxed mt-0.5">
                              {opt.text[selectedLang] || opt.text.en}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* SJT Back / Next Navigation */}
                  <div className="flex justify-between items-center mt-6 flex-wrap gap-3">
                    <button
                      onClick={() => {
                        if (sjtIndex > 0) {
                          setSjtIndex(sjtIndex - 1);
                          setSjtStartTime(Date.now());
                        } else if (sjtSet === "SET_B") {
                          setSjtSet("SET_A");
                          setSjtIndex(19);
                          setSjtStartTime(Date.now());
                        }
                      }}
                      disabled={sjtIndex === 0 && sjtSet === "SET_A"}
                      className={`px-5 py-3 border border-[#ffffff26] rounded-[2px] text-[14px] font-semibold ${
                        sjtIndex === 0 && sjtSet === "SET_A"
                          ? "opacity-30 cursor-not-allowed text-[#8a908c]"
                          : "text-white cursor-pointer hover:bg-white/5"
                      }`}
                    >
                      &larr; Previous Scenario
                    </button>

                    {sjtIndex < 19 ? (
                      <button
                        onClick={() => {
                          if (currentAnswer !== undefined) {
                            setSjtIndex(sjtIndex + 1);
                            setSjtStartTime(Date.now());
                          }
                        }}
                        disabled={currentAnswer === undefined}
                        className={`px-7 py-3 rounded-[2px] font-semibold text-[14px] transition-colors ${
                          currentAnswer !== undefined
                            ? "bg-[#1B7339] text-white cursor-pointer hover:bg-[#12562b]"
                            : "bg-[#ffffff1a] text-[#8a908c] cursor-not-allowed"
                        }`}
                      >
                        Next Scenario &rarr;
                      </button>
                    ) : sjtSet === "SET_A" ? (
                      <button
                        onClick={() => {
                          if (setACompleted) {
                            setSjtSet("SET_B");
                            setSjtIndex(0);
                            setSjtStartTime(Date.now());
                          }
                        }}
                        disabled={!setACompleted}
                        className={`px-7 py-3 rounded-[2px] font-semibold text-[14px] transition-colors ${
                          setACompleted
                            ? "bg-[#1B7339] text-white cursor-pointer hover:bg-[#12562b]"
                            : "bg-[#ffffff1a] text-[#8a908c] cursor-not-allowed"
                        }`}
                      >
                        Complete Set A &amp; Proceed to Set B (Routine Conduct) &rarr;
                      </button>
                    ) : (
                      <button
                        onClick={() => {
                          if (setACompleted && setBCompleted) {
                            setScreen("SURVEY");
                          }
                        }}
                        disabled={!(setACompleted && setBCompleted)}
                        className={`px-7 py-3 rounded-[2px] font-semibold text-[14px] transition-colors ${
                          setACompleted && setBCompleted
                            ? "bg-[#1B7339] text-white cursor-pointer hover:bg-[#12562b]"
                            : "bg-[#ffffff1a] text-[#8a908c] cursor-not-allowed"
                        }`}
                      >
                        Complete All SJT Modules &amp; Proceed to Focus Modules &rarr;
                      </button>
                    )}
                  </div>
                </>
              );
            })()}
          </div>
        )}

        {/* ============ OFF-05: QUESTIONNAIRE / CLINICIAN-APPROVED FOCUS MODULES ============ */}
        {screen === "SURVEY" && (
          <div className="max-w-[760px] mx-auto px-6 py-10 lg:py-14">
            {/* Anti-Scope Narrowing Guardrail Enforcement */}
            {!baselineCompleted ? (
              <div className="bg-[#b83a2f18] border border-[#b83a2f55] rounded-[4px] p-8 text-center text-white">
                <div className="font-heading font-bold text-xl text-[#b83a2f]">
                  ERR_SCOPE_NARROWING_GUARDRAIL
                </div>
                <p className="text-[14px] text-[#cdd2ce] mt-2 leading-relaxed">
                  Session cannot proceed to adaptive focus modules without baseline screening completion.
                  A focused evaluation must layer on top of a general fitness floor, never substitute it.
                </p>
                <button
                  onClick={() => setScreen("BASELINE")}
                  className="mt-5 bg-[#b83a2f] text-white px-6 py-2.5 rounded-[2px] font-semibold text-[13px] cursor-pointer"
                >
                  Return to Mandatory Baseline Screening
                </button>
              </div>
            ) : (
              <>
            <div className="flex justify-between items-center text-[12px] text-[#8a908c]">
              <span className="font-heading font-semibold tracking-[0.06em] text-[#5fd18a]">
                {QUESTIONS[qIndex].cat}
              </span>
              <span>Question {qIndex + 1} of {QUESTIONS.length}</span>
            </div>

            <div className="flex items-center gap-3 mt-3">
              <div className="flex-1 h-1.5 bg-[#ffffff14] rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#1B7339] transition-all duration-300"
                  style={{ width: `${((qIndex + 1) / QUESTIONS.length) * 100}%` }}
                />
              </div>
              <span className="font-heading font-semibold text-[13px] text-[#cdd2ce]">
                Q {qIndex + 1} / {QUESTIONS.length}
              </span>
            </div>

            <div className="bg-[#121814] border border-[#ffffff1a] rounded-[4px] p-8 sm:p-10 mt-7">
              <div className="text-[11px] tracking-[0.14em] text-[#8a908c] font-heading uppercase">
                STATEMENT
              </div>
              <div className="font-heading font-semibold text-2xl sm:text-[24px] leading-snug mt-3 text-white">
                {QUESTIONS[qIndex].text}
              </div>

              <div className="flex flex-col gap-2.5 mt-8">
                {LIKERT_OPTIONS.map((opt, idx) => {
                  const selected = surveyAnswers[qIndex] === idx;
                  return (
                    <button
                      key={idx}
                      onClick={() => {
                        setSurveyAnswers({ ...surveyAnswers, [qIndex]: idx });
                      }}
                      className={`flex items-center gap-4 text-left p-4 rounded-[3px] cursor-pointer border transition-colors ${
                        selected
                          ? "bg-[#1B73391f] border-[#1B7339] text-white"
                          : "bg-transparent border-[#ffffff1a] text-[#cdd2ce] hover:border-white"
                      }`}
                    >
                      <span
                        className={`w-6 h-6 rounded-[3px] flex items-center justify-center font-heading font-bold text-[13px] border ${
                          selected
                            ? "bg-[#1B7339] border-[#1B7339] text-white"
                            : "bg-[#0d1210] border-[#ffffff26] text-[#8a908c]"
                        }`}
                      >
                        {idx + 1}
                      </span>
                      <span className="text-[15px] font-medium">{opt}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex justify-between mt-6">
              <button
                onClick={() => setQIndex(Math.max(0, qIndex - 1))}
                disabled={qIndex === 0}
                className={`px-5 py-3 border border-[#ffffff26] rounded-[2px] text-[14px] font-semibold ${
                  qIndex === 0 ? "text-[#5c635e] cursor-not-allowed" : "text-[#cdd2ce] cursor-pointer"
                }`}
              >
                &larr; Previous Question
              </button>
              <button
                onClick={() => {
                  if (qIndex < QUESTIONS.length - 1) {
                    setQIndex(qIndex + 1);
                  } else {
                    setScreen("VOICE");
                  }
                }}
                className="bg-[#1B7339] hover:bg-[#12562b] text-white px-6 py-3 rounded-[2px] font-semibold text-[14px] cursor-pointer"
              >
                Save &amp; Continue &rarr;
              </button>
            </div>
            </>
            )}
          </div>
        )}

        {/* ============ OFF-05: VOICE INTERVIEW ============ */}
        {screen === "VOICE" && (
          <div className="max-w-[760px] mx-auto px-6 py-10 lg:py-14">
            <div className="text-[11px] tracking-[0.14em] text-[#5fd18a] font-semibold uppercase font-heading">
              TOPIC 4 OF 8 &middot; DUTY-RELEVANT TRAUMA EXPOSURE
            </div>
            <h1 className="font-heading font-bold text-3xl text-white mt-2">
              Structured Voice Interview
            </h1>

            <div className="bg-[#121814] border border-[#ffffff1a] rounded-[4px] p-8 mt-6">
              <div className="text-[11px] tracking-[0.14em] text-[#8a908c] font-heading uppercase">
                PROMPT
              </div>
              <p className="text-xl leading-snug mt-3 text-white">
                Describe a recent situation on duty that you found stressful, and how you managed it afterward.
              </p>

              {/* Audio visualizer */}
              <div className="h-16 mt-7 flex items-center gap-1 bg-[#0d1210] border border-[#ffffff14] rounded-[3px] px-3">
                {Array.from({ length: 50 }).map((_, i) => (
                  <span
                    key={i}
                    className={`flex-1 h-[60%] rounded-[1px] ${
                      isRecording ? "bg-[#5fd18a] animate-pulse" : "bg-[#2a332c]"
                    }`}
                  />
                ))}
              </div>

              <div className="flex items-center gap-4 mt-6">
                <button
                  onClick={() => {
                    if (isRecording) {
                      setIsRecording(false);
                      setHasRecording(true);
                    } else {
                      setIsRecording(true);
                      setRecSeconds(0);
                    }
                  }}
                  className="bg-[#1B7339] hover:bg-[#12562b] text-white px-6 py-3.5 rounded-[2px] font-semibold text-[15px] cursor-pointer flex items-center gap-2"
                >
                  <span
                    className={`w-3 h-3 bg-white ${
                      isRecording ? "rounded-none" : "rounded-full"
                    }`}
                  />
                  {isRecording ? "Stop Recording" : "Start Voice Recording"}
                </button>
                <span className="font-heading font-semibold text-lg text-[#cdd2ce]">
                  {Math.floor(recSeconds / 60)}:{String(recSeconds % 60).padStart(2, "0")}
                </span>
                <span className="text-[12px] text-[#8a908c]">min 10s &bull; max 180s</span>
              </div>
            </div>

            <button
              onClick={() => setScreen("SYNC")}
              disabled={!hasRecording && recSeconds < 5}
              className={`w-full mt-6 p-4 rounded-[2px] font-semibold text-[15px] transition-colors ${
                hasRecording || recSeconds >= 5
                  ? "bg-[#1B7339] text-white cursor-pointer hover:bg-[#12562b]"
                  : "bg-[#ffffff1a] text-[#8a908c] cursor-not-allowed"
              }`}
            >
              Save Audio Response &amp; Proceed to Sync
            </button>
          </div>
        )}

        {/* ============ OFF-06: SYNC ============ */}
        {screen === "SYNC" && (
          <div className="min-h-[75vh] flex items-center justify-center p-6 text-center">
            <div className="max-w-md w-full">
              <div className="w-36 h-36 mx-auto rounded-full border-4 border-[#1B7339] flex flex-col items-center justify-center bg-[#1B733910] mb-6">
                <div className="font-heading font-bold text-4xl text-white">
                  {syncPct}%
                </div>
                <div className="text-[10px] tracking-widest text-[#8a908c] uppercase">
                  SYNCING
                </div>
              </div>

              <div className="inline-flex items-center gap-2 border border-[#1B733955] bg-[#1B73391a] px-3.5 py-1.5 rounded-[2px] text-[11px] font-semibold tracking-[0.1em] text-[#5fd18a] font-heading">
                <span className="w-1.5 h-1.5 rounded-full bg-[#5fd18a] animate-ping" />
                ENCRYPTED PAYLOAD TRANSMISSION
              </div>

              <div className="mt-7 text-left space-y-2 bg-[#121814] border border-[#ffffff14] rounded-[4px] p-4">
                {[
                  "Packaging Self-Report Survey",
                  "Encrypting Audio Interviews",
                  "Uploading to Secure Cloud Storage",
                  "Verifying Payload Integrity",
                ].map((stepLabel, idx) => (
                  <div
                    key={idx}
                    className="p-3 bg-[#0d1210] rounded-[2px] flex items-center justify-between text-[13.5px]"
                  >
                    <span className={idx <= syncStep ? "text-white" : "text-[#5c635e]"}>
                      {stepLabel}
                    </span>
                    <span
                      className={`text-[11px] font-heading font-semibold ${
                        idx < syncStep
                          ? "text-[#5fd18a]"
                          : idx === syncStep
                          ? "text-[#f0b429]"
                          : "text-[#5c635e]"
                      }`}
                    >
                      {idx < syncStep ? "COMPLETE" : idx === syncStep ? "IN PROGRESS" : "PENDING"}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* ============ OFF-07: DONE ============ */}
        {screen === "DONE" && (
          <div className="min-h-[75vh] flex items-center justify-center p-6 text-center">
            <div className="max-w-md w-full">
              <div className="w-20 h-20 mx-auto rounded-full border-2 border-[#1B7339] bg-[#1B73391a] text-[#5fd18a] text-4xl flex items-center justify-center font-bold mb-6">
                ✓
              </div>

              <h1 className="font-heading font-bold text-3xl text-white">
                Assessment Submitted
              </h1>
              <p className="text-[14px] text-[#8a908c] mt-2.5 leading-relaxed">
                Your responses are securely uploaded and verified. You may now leave the station.
              </p>

              <div className="mt-6 bg-[#121814] border border-[#ffffff1a] rounded-[4px] p-6 text-left space-y-3">
                <div className="flex justify-between text-[13px]">
                  <span className="text-[#8a908c]">Completed</span>
                  <span className="font-heading font-semibold text-white">
                    21 Jul 2026, 15:45 WAT
                  </span>
                </div>
                <div className="flex justify-between text-[13px] items-center">
                  <span className="text-[#8a908c]">Tracking Ticket</span>
                  <span className="font-heading font-bold text-[16px] text-[#5fd18a]">
                    #ALT-8920-ABJ
                  </span>
                </div>
              </div>

              <button
                onClick={() => setScreen("PIN")}
                className="w-full mt-6 bg-[#1B7339] hover:bg-[#12562b] text-white font-semibold text-[15px] p-4 rounded-[2px] cursor-pointer"
              >
                Finish &amp; Exit Station
              </button>
              <p className="text-[12px] text-[#8a908c] mt-4">
                Station locking in <strong className="text-[#e8897f] font-heading">{lockCountdown}s</strong> &middot; all client memory zeroed
              </p>
            </div>
          </div>
        )}

        {/* ============ OFF-08: OFFICER MOBILE STATUS PORTAL ============ */}
        {screen === "STATUS" && (
          <div className="bg-[#F8F9FA] text-[#121814] min-h-screen p-6 sm:p-10">
            <div className="max-w-md mx-auto">
              <div className="flex items-center justify-between">
                <div className="text-[11px] font-semibold tracking-[0.14em] text-[#1B7339] font-heading uppercase">
                  PERSONAL PORTAL &middot; MOBILE / WEB
                </div>
                <Link href="/" className="text-[12px] font-semibold text-[#121814] hover:text-[#1B7339] transition-colors">
                  Return Home &rarr;
                </Link>
              </div>

              {/* Profile Card */}
              <div className="bg-[#0d1210] text-white rounded-[6px] p-6 mt-3">
                <div className="font-heading font-bold text-xl">{officerNameParam}</div>
                <div className="text-[12.5px] text-[#8a908c] mt-1">
                  {officerRankParam} &bull; {serviceNoParam} &bull; {agencyParam}
                </div>
              </div>

              {/* Status Certificate Card */}
              <div
                className="bg-white border border-[#e2e5e3] rounded-[6px] p-6 mt-4 shadow-sm"
                style={{
                  borderTop: `4px solid ${
                    certStatus === "FIT" ? "#1B7339" : certStatus === "UNFIT" ? "#b83a2f" : "#b8791f"
                  }`,
                }}
              >
                <div className="inline-flex items-center gap-2 bg-[#1B733910] border border-[#1B7339] px-3.5 py-1.5 rounded-[2px]">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#1B7339]" />
                  <span className="font-heading font-bold text-[15px] text-[#1B7339]">
                    STATUS: {certStatus}
                  </span>
                </div>

                <div className="flex gap-8 mt-5">
                  <div>
                    <div className="text-[11px] text-[#8a908c]">ISSUE DATE</div>
                    <div className="font-heading font-semibold text-[15px] text-[#121814] mt-0.5">
                      14 Feb 2026
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] text-[#8a908c]">EXPIRES</div>
                    <div className="font-heading font-semibold text-[15px] text-[#121814] mt-0.5">
                      14 Feb 2027
                    </div>
                  </div>
                </div>

                <button
                  onClick={() => setModalOpen(true)}
                  className="w-full mt-6 bg-[#121814] text-white p-3.5 rounded-[3px] font-semibold text-[14px] cursor-pointer"
                >
                  Request Independent Second Review (Appeal)
                </button>
              </div>
            </div>
          </div>
        )}
          </>
        )}
      </main>

      {/* APPEAL MODAL */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
          <div className="bg-[#121814] border border-[#ffffff1a] rounded-[6px] max-w-md w-full p-7 text-white">
            <h3 className="font-heading font-bold text-xl text-white">
              Request Second Review
            </h3>
            <p className="text-[13.5px] text-[#a7ada9] mt-2 leading-relaxed">
              An independent psychiatrist will re-evaluate your case file. You may provide reason notes below.
            </p>
            <textarea
              value={appealReason}
              onChange={(e) => setAppealReason(e.target.value)}
              placeholder="Reason for appeal (optional)..."
              className="w-full mt-4 min-h-[90px] bg-[#0d1210] text-white border border-[#ffffff26] rounded-[3px] p-3 text-[14px] focus:outline-none focus:border-[#5fd18a]"
            />
            <div className="flex gap-3 mt-5">
              <button
                onClick={() => {
                  setModalOpen(false);
                  alert("Appeal submitted for clinical re-evaluation.");
                }}
                className="flex-1 bg-[#1B7339] text-white p-3 font-semibold text-[14px] rounded-[2px] cursor-pointer"
              >
                Submit Appeal
              </button>
              <button
                onClick={() => setModalOpen(false)}
                className="flex-1 bg-transparent border border-[#ffffff26] text-[#cdd2ce] p-3 font-semibold text-[14px] rounded-[2px] cursor-pointer"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* TRACK CORRECTION REQUEST MODAL */}
      {showTrackCorrectionModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
          <div className="bg-[#121814] border border-[#5fd18a55] rounded-[6px] max-w-md w-full p-7 text-white relative shadow-2xl">
            <h3 className="font-heading font-bold text-xl text-white flex items-center gap-2">
              <span>🚩</span> Flag Track as Incorrect
            </h3>
            <p className="text-[13px] text-[#a7ada9] mt-2 leading-relaxed">
              Under Section 3 Clinical Governance, officers cannot self-edit their assigned evaluation track. If your official posting has changed, submit a note below to notify your Agency Administrator.
            </p>
            
            <div className="mt-4 p-3 bg-[#0c110e] border border-[#ffffff1a] rounded-[3px] text-[12px] space-y-1">
              <div>• <strong>Current Registered Track:</strong> <span className="text-[#5fd18a] font-bold">{assignmentTrack}</span></div>
              <div>• <strong>Officer:</strong> {officerNameParam} ({serviceNoParam})</div>
            </div>

            {trackCorrectionSent ? (
              <div className="mt-4 p-4 bg-[#1B733926] border border-[#1B7339] rounded-[3px] text-center text-[13px] text-[#5fd18a]">
                ✓ Correction request submitted to {agencyParam} Admin. Your intake will proceed under your registered track for this session.
              </div>
            ) : (
              <>
                <textarea
                  value={trackCorrectionNote}
                  onChange={(e) => setTrackCorrectionNote(e.target.value)}
                  placeholder="e.g., I was reassigned from Desk Duty to Field Checkpoint Duty last week..."
                  className="w-full mt-4 min-h-[90px] bg-[#0d1210] text-white border border-[#ffffff26] rounded-[3px] p-3 text-[13.5px] focus:outline-none focus:border-[#5fd18a]"
                />
                <div className="flex gap-3 mt-5">
                  <button
                    type="button"
                    onClick={() => {
                      setTrackCorrectionSent(true);
                      setTimeout(() => {
                        setShowTrackCorrectionModal(false);
                        setTrackCorrectionSent(false);
                        setTrackCorrectionNote("");
                      }, 2000);
                    }}
                    className="flex-1 bg-[#1B7339] text-white p-3 font-semibold text-[13.5px] rounded-[2px] cursor-pointer"
                  >
                    Submit Note to Admin
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowTrackCorrectionModal(false)}
                    className="bg-transparent border border-[#ffffff26] text-[#cdd2ce] p-3 text-[13px] rounded-[2px] cursor-pointer"
                  >
                    Close
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default function OfficerStationPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#0d1210] text-white flex items-center justify-center">Loading Officer Station...</div>}>
      <StationContent />
    </Suspense>
  );
}
