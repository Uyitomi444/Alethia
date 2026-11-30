"use client";

import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import React, { useCallback, useEffect, useRef, useState, useMemo } from "react";
import { evaluateAssessment, formatDateTimeWAT } from "@/lib/assessment";
import type { DeterminationType, OfficerAnswer, PriorityTier } from "@/lib/assessment";

interface OfficerRecord {
  id: string;
  sessionId: string;
  officerId: string;
  name: string;
  rank: string;
  badge: string;
  unit: string;
  agency: string | null;
  tier: PriorityTier;
  flagSummary?: string;
  flags?: { type: "alert" | "info" | "success"; text: string }[];
  answers?: OfficerAnswer[];
  completedAt: string;
  submittedAt: number;
  hasVoice: boolean;
}

const shortSession = (id: string) => id.replace(/-/g, "").slice(0, 8).toUpperCase();

function formatClock(seconds: number | null): string {
  if (seconds == null || !isFinite(seconds)) return "—";
  const s = Math.max(0, Math.round(seconds));
  return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
}

async function fetchJson(url: string, init?: RequestInit) {
  const res = await fetch(url, init);
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.success) throw new Error(data.error || `Request failed (${res.status})`);
  return data;
}

const TIER_STYLES: Record<PriorityTier, { bg: string; text: string; dot: string }> = {
  URGENT: { bg: "#b83a2f1f", text: "#f87171", dot: "#ef4444" },
  ELEVATED: { bg: "#b8791f1f", text: "#fbbf24", dot: "#f59e0b" },
  ROUTINE: { bg: "#1B73391f", text: "#5fd18a", dot: "#10b981" },
};

const TIER_WEIGHT: Record<PriorityTier, number> = {
  URGENT: 3,
  ELEVATED: 2,
  ROUTINE: 1,
};

function getSubmissionTime(item: OfficerRecord): number {
  return item.submittedAt;
}

export default function PsychiatristPortalPage() {
  const router = useRouter();

  const [officers, setOfficers] = useState<OfficerRecord[]>([]);
  const [me, setMe] = useState<{ fullName: string; mdcnNumber: string | null } | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const loadQueue = useCallback(async () => {
    try {
      const d = await fetchJson("/api/psychiatrist/queue");
      setOfficers(d.queue);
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
    const first = setTimeout(loadQueue, 0);
    const interval = setInterval(loadQueue, 30000);
    return () => {
      clearTimeout(first);
      clearInterval(interval);
    };
  }, [loadQueue]);

  // Screen View: "queue" | "detail"
  const [screen, setScreen] = useState<"queue" | "detail">("queue");
  const [selectedCase, setSelectedCase] = useState<OfficerRecord | null>(null);

  // Review Detail States - notes box MUST start empty (placeholder only) and be required
  const [clinicalNotes, setClinicalNotes] = useState("");
  const [notesError, setNotesError] = useState("");
  // Printed on the certificate / referral document (unlike clinical notes, which stay private)
  const [limitationsText, setLimitationsText] = useState("");
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);
  const [voiceSignedUrl, setVoiceSignedUrl] = useState<string | null>(null);
  const [voiceState, setVoiceState] = useState<"loading" | "ready" | "missing" | "error">("loading");
  const [audioDuration, setAudioDuration] = useState<number | null>(null);
  const [audioPosition, setAudioPosition] = useState(0);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const probingDuration = useRef(false);

  // MediaRecorder webm files carry no duration header (duration === Infinity in Chrome).
  // Seeking far past the end makes the browser compute the real length.
  const handleLoadedMetadata = () => {
    const a = audioRef.current;
    if (!a) return;
    if (isFinite(a.duration) && a.duration > 0) {
      setAudioDuration(a.duration);
    } else {
      probingDuration.current = true;
      a.currentTime = 1e101;
    }
  };
  const handleTimeUpdate = () => {
    const a = audioRef.current;
    if (!a) return;
    if (probingDuration.current) {
      if (isFinite(a.duration) && a.duration > 0) {
        probingDuration.current = false;
        setAudioDuration(a.duration);
        a.currentTime = 0;
      }
      return;
    }
    setAudioPosition(a.currentTime);
  };
  const handleDurationChange = () => {
    const a = audioRef.current;
    if (a && isFinite(a.duration) && a.duration > 0) setAudioDuration(a.duration);
  };
  const togglePlayback = () => {
    const a = audioRef.current;
    if (!a || voiceState !== "ready") return;
    if (a.paused) {
      a.play().catch(() => setVoiceState("error"));
    } else {
      a.pause();
    }
  };
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Filter officers awaiting review and sort by priority (Urgent → Elevated → Routine) and then by submission time
  const reviewQueue = useMemo(() => {
    return [...officers].sort((a, b) => {
        const tierA: PriorityTier = a.tier || "ROUTINE";
        const tierB: PriorityTier = b.tier || "ROUTINE";
        const weightA = TIER_WEIGHT[tierA] || 1;
        const weightB = TIER_WEIGHT[tierB] || 1;

        // 1. Primary: Priority (Urgent → Elevated → Routine)
        if (weightB !== weightA) {
          return weightB - weightA;
        }

        // 2. Secondary: Submission time (most recent first)
        const timeA = getSubmissionTime(a);
        const timeB = getSubmissionTime(b);
        return timeB - timeA;
      });
  }, [officers]);

  // Dynamic evaluation for selected case
  const evaluatedCase = useMemo(() => {
    if (!selectedCase) return null;
    if (selectedCase.answers && selectedCase.answers.length > 0) {
      const raw = selectedCase.answers.map((a) => ({
        question: a.question,
        answer: a.answer,
        domain: a.domain,
      }));
      return evaluateAssessment(raw);
    }
    return null;
  }, [selectedCase]);

  const displayTier: PriorityTier = evaluatedCase?.tier || selectedCase?.tier || "ROUTINE";
  const displayFlags = evaluatedCase?.flags || selectedCase?.flags || [];
  const displayAnswers = evaluatedCase?.scoredAnswers || selectedCase?.answers || [];

  const handleLogout = async () => {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } catch {}
    router.push("/auth");
  };

  const handleOpenDetail = (item: OfficerRecord) => {
    setSelectedCase(item);
    // Notes box starts EMPTY (placeholder only)
    setClinicalNotes("");
    setLimitationsText("");
    setNotesError("");
    setScreen("detail");
    setIsPlayingAudio(false);
    setVoiceSignedUrl(null);
    setVoiceState("loading");
    setAudioDuration(null);
    setAudioPosition(0);
    probingDuration.current = false;

    // Fetch 5-minute signed URL from Supabase Storage for private voice audio
    fetch("/api/psychiatrist/media-signed-url", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ sessionId: item.sessionId, kind: "voice" }),
    })
      .then(async (res) => {
        const data = await res.json().catch(() => ({}));
        if (res.ok && data.success && data.signedUrl) {
          setVoiceSignedUrl(data.signedUrl);
          setVoiceState("ready");
        } else {
          setVoiceState(res.status === 404 ? "missing" : "error");
        }
      })
      .catch(() => setVoiceState("error"));
  };

  const handleDecision = async (determination: DeterminationType) => {
    if (!selectedCase || submitting) return;

    // Notes field is required
    if (determination === "REFERRED" && !limitationsText.trim()) {
      setNotesError("Enter the referral reason — it is printed on the referral document.");
      return;
    }
    if (!clinicalNotes.trim()) {
      setNotesError("Clinical evaluation notes are required before certifying or referring.");
      return;
    }
    setNotesError("");
    setSubmitting(true);

    try {
      await fetchJson("/api/clinical/review", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sessionId: selectedCase.sessionId,
          determination: determination.toLowerCase(),
          clinicalNotes: clinicalNotes.trim(),
          limitations: limitationsText.trim() || null,
        }),
      });
    } catch (err) {
      setNotesError(`Determination was NOT saved: ${(err as Error).message}`);
      setSubmitting(false);
      return;
    }
    setSubmitting(false);

    const actionText =
      determination === "FIT"
        ? `✓ Determination recorded: Officer ${selectedCase.name} (${selectedCase.badge}) certified FIT for duty.`
        : `✓ Determination recorded: Officer ${selectedCase.name} (${selectedCase.badge}) REFERRED for secondary in-person clinical review.`;

    setToastMessage(actionText);
    setScreen("queue");
    setSelectedCase(null);
    setClinicalNotes("");
    loadQueue();

    setTimeout(() => {
      setToastMessage(null);
    }, 4500);
  };

  return (
    <div className="min-h-screen bg-[#0d1210] text-[#F8F9FA] flex flex-col font-sans">
      {/* Top Clinical Header */}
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
                  Clinical Review
                </span>
              </div>
            </Link>
          </div>

          <div className="flex items-center gap-4">
            <div className="hidden sm:block text-right">
              <div className="text-[13px] font-semibold text-white">{me?.fullName ?? "—"}</div>
              <div className="text-[10.5px] text-[#8a908c]">
                Consultant Psychiatrist{me?.mdcnNumber ? <> &middot; MDCN {me.mdcnNumber}</> : null}
              </div>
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

      {/* Main Screen Content */}
      <main className="flex-1 max-w-[1320px] w-full mx-auto px-4 sm:px-6 py-8">
        {loadError && (
          <div role="alert" className="mb-5 p-3 border border-[#b83a2f55] bg-[#b83a2f1a] text-[#f87171] text-[13px] rounded-[2px] flex items-center justify-between gap-3">
            <span>Could not load review queue: {loadError}</span>
            <button onClick={loadQueue} className="text-[12px] font-semibold underline cursor-pointer bg-transparent border-none text-[#f87171]">
              Retry
            </button>
          </div>
        )}
        {loading && !loadError && <div className="mb-5 text-[13px] text-[#8a908c]">Loading review queue…</div>}
        {/* Toast confirmation */}
        {toastMessage && (
          <div className="mb-6 p-4 rounded-[2px] bg-[#1B7339]/20 border border-[#1B7339] text-[#5fd18a] text-[13.5px] font-medium animate-in fade-in flex items-center justify-between">
            <span>{toastMessage}</span>
            <button
              onClick={() => setToastMessage(null)}
              className="text-[#5fd18a] hover:text-white font-bold ml-4"
            >
              ✕
            </button>
          </div>
        )}

        {/* ======================================================== */}
        {/* SCREEN 1: REVIEW QUEUE                                   */}
        {/* ======================================================== */}
        {screen === "queue" && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h1 className="font-heading font-bold text-2xl text-white">
                  Completed Assessment Review Queue
                </h1>
                <p className="text-[13px] text-[#8a908c] mt-1">
                  Proctored CBT intakes sorted by priority (Urgent → Elevated → Routine) and submission time.
                </p>
              </div>
              <div className="text-[12px] text-[#8a908c] bg-[#121814] border border-[#ffffff14] px-3.5 py-2 rounded-[2px]">
                Pending Evaluations: <span className="text-white font-bold">{reviewQueue.length}</span>
              </div>
            </div>

            {reviewQueue.length === 0 ? (
              <div className="bg-[#121814] border border-[#ffffff14] rounded-[3px] p-12 text-center text-[#8a908c]">
                <div className="w-12 h-12 rounded-full bg-[#1B7339]/20 border border-[#1B7339] flex items-center justify-center mx-auto mb-3 text-[#5fd18a] font-bold text-lg">
                  ✓
                </div>
                <div className="text-white font-semibold text-base">Review Queue Clear</div>
                <p className="text-[13px] text-[#8a908c] mt-1 max-w-sm mx-auto">
                  All submitted officer intakes have been evaluated and certified. Newly submitted sessions from the testing hall will appear here automatically.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {reviewQueue.map((item) => {
                  const itemTier: PriorityTier = item.tier || "ROUTINE";
                  const tierCfg = TIER_STYLES[itemTier];
                  return (
                    <div
                      key={item.id}
                      className="bg-[#121814] border border-[#ffffff14] hover:border-[#1B733966] p-5 rounded-[2px] transition-colors flex flex-col md:flex-row md:items-center justify-between gap-4"
                    >
                      <div className="space-y-1.5">
                        <div className="flex items-center gap-3">
                          <span className="font-mono text-[12px] text-[#5fd18a] font-bold">
                            {shortSession(item.sessionId)}
                          </span>
                          <span
                            className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-[2px] text-[10.5px] font-bold tracking-wider uppercase"
                            style={{ backgroundColor: tierCfg.bg, color: tierCfg.text }}
                          >
                            <span
                              className="w-1.5 h-1.5 rounded-full"
                              style={{ backgroundColor: tierCfg.dot }}
                            />
                            {itemTier}
                          </span>
                          <span className="text-[11px] text-[#8a908c]">{formatDateTimeWAT(item.completedAt)}</span>
                        </div>

                        <div className="font-heading font-semibold text-lg text-white">
                          {item.name} &middot; {item.rank}
                        </div>

                        <div className="text-[12.5px] text-[#a7ada9] flex flex-wrap gap-2">
                          <span className="font-mono text-[#8a908c]">{item.badge}</span>
                          <span>&bull;</span>
                          <span>{item.unit}</span>
                          <span>&bull;</span>
                          <span>{item.agency ?? "—"}</span>
                        </div>

                        <div className="text-[12.5px] text-[#b9beba] pt-1">
                          <span className="text-[#8a908c]">Summary: </span>
                          {item.flagSummary || "Proctored questionnaire completed · Ready for review"}
                        </div>
                      </div>

                      <div className="shrink-0">
                        <button
                          onClick={() => handleOpenDetail(item)}
                          className="w-full md:w-auto text-[13px] font-semibold text-white bg-[#1B7339] hover:bg-[#12562b] px-5 py-2.5 rounded-[2px] transition-colors cursor-pointer text-center"
                        >
                          Open Review →
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* ======================================================== */}
        {/* SCREEN 2: REVIEW DETAIL                                  */}
        {/* ======================================================== */}
        {screen === "detail" && selectedCase && (
          <div className="space-y-6">
            {/* Top Back Navigation & Officer Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#ffffff14]">
              <div>
                <button
                  onClick={() => setScreen("queue")}
                  className="text-[12.5px] font-semibold text-[#8a908c] hover:text-white flex items-center gap-1 mb-2 transition-colors cursor-pointer"
                >
                  ← Back to Review Queue
                </button>
                <div className="flex items-center gap-3">
                  <h1 className="font-heading font-bold text-2xl text-white">
                    {selectedCase.name} &middot; {selectedCase.rank}
                  </h1>
                  <span
                    className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-[2px] text-[11px] font-bold tracking-wider uppercase"
                    style={{
                      backgroundColor: TIER_STYLES[displayTier].bg,
                      color: TIER_STYLES[displayTier].text,
                    }}
                  >
                    <span
                      className="w-1.5 h-1.5 rounded-full"
                      style={{ backgroundColor: TIER_STYLES[displayTier].dot }}
                    />
                    {displayTier} PRIORITY
                  </span>
                </div>
                <div className="text-[12.5px] text-[#a7ada9] flex flex-wrap gap-2 mt-1">
                  <span className="font-mono text-[#5fd18a]">{selectedCase.badge}</span>
                  <span>&bull;</span>
                  <span>{selectedCase.unit}</span>
                  <span>&bull;</span>
                  <span>{selectedCase.agency ?? "—"}</span>
                  <span>&bull;</span>
                  <span className="text-[#8a908c]">Submitted: {formatDateTimeWAT(selectedCase.completedAt)}</span>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <span className="text-[11.5px] font-mono text-[#8a908c] bg-[#121814] border border-[#ffffff14] px-3 py-1.5 rounded-[2px]">
                  <span title={selectedCase.sessionId}>SESSION: {shortSession(selectedCase.sessionId)}</span>
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Left Column: Answers & Voice Recording (7 cols) */}
              <div className="lg:col-span-7 space-y-6">
                {/* 1. Answers Summary */}
                <div className="bg-[#121814] border border-[#ffffff14] p-5 rounded-[2px]">
                  <h2 className="font-heading font-bold text-base text-white mb-3 flex items-center justify-between">
                    <span>Psychometric Answers Summary</span>
                    <span className="text-[11px] font-normal text-[#8a908c]">
                      {displayAnswers.length} Probes Recorded
                    </span>
                  </h2>

                  <div className="space-y-2.5 max-h-[440px] overflow-y-auto pr-1">
                    {displayAnswers.map((ans, idx) => {
                      const isHighRisk = ans.riskLevel === "high";
                      const isModerateRisk = ans.riskLevel === "moderate";

                      return (
                        <div
                          key={idx}
                          className={`p-3 rounded-[2px] border text-[13px] ${
                            isHighRisk
                              ? "bg-[#b83a2f14] border-[#b83a2f55]"
                              : isModerateRisk
                              ? "bg-[#b8791f14] border-[#b8791f55]"
                              : "bg-[#18201a] border-[#ffffff0f]"
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2 mb-1">
                            <span className="text-[11px] font-semibold text-[#8a908c] uppercase">
                              {ans.domain}
                            </span>
                            <span
                              className={`font-semibold px-2 py-0.5 rounded text-[11px] ${
                                isHighRisk
                                  ? "bg-[#b83a2f26] border border-[#b83a2f66] text-[#f87171]"
                                  : isModerateRisk
                                  ? "bg-[#b8791f26] border border-[#b8791f66] text-[#fbbf24]"
                                  : "bg-[#1B733922] text-[#5fd18a]"
                              }`}
                            >
                              Response: {ans.answer}
                              {isHighRisk && " · High Risk"}
                              {isModerateRisk && " · Moderate Risk"}
                            </span>
                          </div>
                          <p className="text-[#dcdfdc] leading-snug mb-0">{ans.question}</p>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* 2. Voice Recording Prompt Read Aloud */}
                <div className="bg-[#121814] border border-[#ffffff14] p-5 rounded-[2px]">
                  <h2 className="font-heading font-bold text-base text-white mb-3 flex items-center justify-between">
                    <span>Voice Prompt Audio &amp; Reading</span>
                    <span className="text-[11px] font-mono text-[#5fd18a]" data-testid="voice-duration">
                      {formatClock(audioDuration)}
                    </span>
                  </h2>

                  {/* Audio Player Controller */}
                  <div className="bg-[#18201a] border border-[#ffffff14] p-4 rounded-[2px] flex items-center gap-4 mb-4">
                    {voiceSignedUrl && (
                      <audio
                        ref={audioRef}
                        src={voiceSignedUrl}
                        preload="metadata"
                        onLoadedMetadata={handleLoadedMetadata}
                        onDurationChange={handleDurationChange}
                        onTimeUpdate={handleTimeUpdate}
                        onPlay={() => setIsPlayingAudio(true)}
                        onPause={() => setIsPlayingAudio(false)}
                        onEnded={() => {
                          setIsPlayingAudio(false);
                          setAudioPosition(0);
                        }}
                        onError={() => setVoiceState("error")}
                        className="hidden"
                      />
                    )}
                    <button
                      onClick={togglePlayback}
                      disabled={voiceState !== "ready"}
                      className="w-10 h-10 rounded-full bg-[#1B7339] hover:bg-[#12562b] disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center text-white shrink-0 transition-colors cursor-pointer"
                      aria-label={isPlayingAudio ? "Pause Audio" : "Play Audio"}
                    >
                      {isPlayingAudio ? "❚❚" : "▶"}
                    </button>
                    <div className="flex-1">
                      <div className="flex items-center justify-between text-[11px] text-[#8a908c] mb-1">
                        <span>
                          {voiceState === "loading"
                            ? "Loading recording…"
                            : voiceState === "missing"
                            ? "No voice recording on file for this session"
                            : voiceState === "error"
                            ? "Recording could not be loaded — reopen the case to retry"
                            : isPlayingAudio
                            ? "Playing proctored voice recording"
                            : "Proctored voice recording"}
                        </span>
                        <span className="font-mono">
                          {formatClock(audioPosition)} / {formatClock(audioDuration)}
                        </span>
                      </div>
                      <div className="h-1.5 w-full bg-white/10 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-[#5fd18a] transition-[width] duration-200"
                          style={{ width: audioDuration ? `${Math.min(100, (audioPosition / audioDuration) * 100)}%` : "0%" }}
                        />
                      </div>
                    </div>
                  </div>

                  {/* Prompt Read Aloud (Requirement 3: show exact prompt labelled "Prompt read aloud") */}
                  <div className="border border-[#ffffff10] bg-[#161c18] p-3.5 rounded-[2px]">
                    <div className="text-[11px] font-semibold text-[#8a908c] uppercase tracking-wider mb-1.5">
                      Prompt read aloud:
                    </div>
                    <p className="text-[13px] leading-relaxed text-[#c5c9c6] italic mb-0">
                      &ldquo;I, {selectedCase.name}, service number {selectedCase.badge}, hereby confirm my identity and verify that I am undertaking this evaluation in person.&rdquo;
                    </p>
                  </div>
                </div>
              </div>

              {/* Right Column: Flags & Required Notes (5 cols) */}
              <div className="lg:col-span-5 space-y-6">
                {/* Clinical Flags Card */}
                <div className="bg-[#121814] border border-[#ffffff14] p-5 rounded-[2px]">
                  <h2 className="font-heading font-bold text-base text-white mb-3 flex items-center justify-between">
                    <span>Clinical Indicators &amp; Flags</span>
                    <span className="text-[11px] font-mono text-[#8a908c]">
                      {displayFlags.length} Indicators
                    </span>
                  </h2>
                  <div className="space-y-2.5">
                    {displayFlags.map((flag, idx) => (
                      <div
                        key={idx}
                        className={`p-3 rounded-[2px] border text-[12.5px] leading-snug flex items-start gap-2.5 ${
                          flag.type === "alert"
                            ? "bg-[#b83a2f14] border-[#b83a2f44] text-[#fca5a5]"
                            : flag.type === "info"
                            ? "bg-[#b8791f14] border-[#b8791f44] text-[#fde047]"
                            : "bg-[#1B733914] border-[#1B733944] text-[#86efac]"
                        }`}
                      >
                        <span className="shrink-0 mt-0.5">•</span>
                        <span>{flag.text}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Determination & Notes Card - Notes box starts EMPTY and is REQUIRED */}
                <div className="bg-[#121814] border border-[#ffffff14] p-5 rounded-[2px]">
                  <h2 className="font-heading font-bold text-base text-white mb-3">
                    Psychiatrist Sign-Off &amp; Rationale
                  </h2>

                  <div className="mb-4">
                    <div className="flex items-center justify-between mb-1.5">
                      <label
                        htmlFor="notes-textarea"
                        className="block text-[11.5px] font-semibold text-[#8a908c] uppercase tracking-wider"
                      >
                        Clinical Evaluation Notes <span className="text-[#f87171]">*</span>
                      </label>
                      <span className="text-[11px] text-[#8a908c]">Required</span>
                    </div>
                    <textarea
                      id="notes-textarea"
                      rows={5}
                      value={clinicalNotes}
                      onChange={(e) => {
                        setClinicalNotes(e.target.value);
                        if (e.target.value.trim()) setNotesError("");
                      }}
                      placeholder="Enter clinical evaluation notes, behavioral observations, and certification rationale (required)..."
                      className={`w-full bg-[#18201a] border rounded-[2px] p-3 text-[13px] text-white placeholder-[#5c635e] focus:outline-none leading-relaxed ${
                        notesError ? "border-[#b83a2f]" : "border-[#ffffff20] focus:border-[#1B7339]"
                      }`}
                    />
                    {notesError && (
                      <div className="text-[12px] text-[#f87171] mt-1.5 font-medium">
                        {notesError}
                      </div>
                    )}
                  </div>

                  <div className="mb-4">
                    <label
                      htmlFor="limitations-textarea"
                      className="block text-[11.5px] font-semibold text-[#8a908c] uppercase tracking-wider mb-1.5"
                    >
                      Duty limitations / referral reason
                    </label>
                    <textarea
                      id="limitations-textarea"
                      rows={2}
                      maxLength={500}
                      value={limitationsText}
                      onChange={(e) => setLimitationsText(e.target.value)}
                      placeholder="Printed on the certificate. Required when referring; leave blank for fit with no restrictions."
                      className="w-full bg-[#18201a] border border-[#ffffff20] focus:border-[#1B7339] rounded-[2px] p-3 text-[13px] text-white placeholder-[#5c635e] focus:outline-none leading-relaxed"
                    />
                    <div className="text-[11px] text-[#8a908c] mt-1">
                      Visible to the officer&apos;s agency and anyone holding the certificate number. Clinical notes above are not.
                    </div>
                  </div>

                  <div className="space-y-3 pt-2">
                    <button
                      onClick={() => handleDecision("FIT")}
                      disabled={submitting}
                      className="w-full py-3 px-4 font-semibold text-[14px] text-white bg-[#1B7339] hover:bg-[#12562b] rounded-[2px] transition-colors cursor-pointer text-center shadow-lg shadow-[#1B7339]/20"
                    >
                      Certify Fit for Duty
                    </button>

                    <button
                      onClick={() => handleDecision("REFERRED")}
                      disabled={submitting}
                      className="w-full py-3 px-4 font-semibold text-[14px] text-[#fca5a5] bg-[#b83a2f22] hover:bg-[#b83a2f33] border border-[#b83a2f55] rounded-[2px] transition-colors cursor-pointer text-center"
                    >
                      Refer for Clinical Review
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
