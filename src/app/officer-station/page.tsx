"use client";

import Link from "next/link";
import Image from "next/image";
import React, { useCallback, useEffect, useRef, useState, Suspense } from "react";
import { ASSESSMENT_QUESTIONS as QUESTIONS } from "@/lib/assessment";
import { reconcileStep, type OfficerStep, type SessionPayload, type StationProgress } from "@/lib/stationFlow";


const LIKERT_OPTIONS = ["Yes", "Sometimes", "No"];

const CONSENT_POINTS = [
  "This assessment evaluates your psychological fitness for duty. It is a routine, recurring check — not a diagnosis of illness, and not a disciplinary process.",
  "You will complete this proctored questionnaire at this secured workstation under supervision. Your answers are encrypted the moment they are recorded.",
  "Your agency receives only an official determination certificate indicating your duty status. Your agency does NOT receive your raw answers or confidential clinical notes.",
  "If you are marked restricted or referred, you have the right to request an independent second review. Under the Nigeria Data Protection Act (NDPA), your data is retained only for clinical governance.",
];

function mediaErrorMessage(err: unknown, device: "camera" | "microphone") {
  const name = (err as DOMException)?.name;
  if (name === "NotAllowedError" || name === "SecurityError")
    return `Access to the ${device} was blocked. Allow ${device} permission for this site in the browser's address bar, then click Retry.`;
  if (name === "NotFoundError" || name === "OverconstrainedError")
    return `No ${device} was found. Check that it is connected, then click Retry.`;
  if (name === "NotReadableError")
    return `The ${device} is in use by another application. Close it, then click Retry.`;
  return `Could not start the ${device}${(err as Error)?.message ? `: ${(err as Error).message}` : ""}.`;
}

async function uploadMedia(kind: "photo" | "voice", blob: Blob, filename: string) {
  const fd = new FormData();
  fd.append("kind", kind);
  fd.append("file", blob, filename);
  const res = await fetch("/api/officer-station/upload-media", { method: "POST", body: fd });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.success) throw new Error(data.error || `Upload failed (${res.status})`);
  return data;
}

const POLL_MS = 3000;

function StationContent() {
  // Flow Step: Exactly 1 through 5
  const [currentStep, setCurrentStepState] = useState<OfficerStep>(1);
  const stepRef = useRef<OfficerStep>(1);
  const setCurrentStep = useCallback((step: OfficerStep) => {
    stepRef.current = step;
    setCurrentStepState(step);
  }, []);

  const [activeSession, setActiveSession] = useState<SessionPayload | null>(null);
  const [officer, setOfficer] = useState<any>(null);
  const [sessionEnded, setSessionEnded] = useState(false);

  const [loadError, setLoadError] = useState("");
  const [submitError, setSubmitError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // Step 1: PIN State
  const [pin, setPin] = useState(["", "", "", "", "", ""]);
  const [pinAttempts, setPinAttempts] = useState(0);
  const [pinError, setPinError] = useState("");
  const [stationLockedLocal, setStationLocked] = useState(false);
  const stationLocked = stationLockedLocal || activeSession?.status === "locked";

  // Step 2: Identity, Hardware & Voice
  const [photoCaptured, setPhotoCaptured] = useState(false);
  const [audioTested, setAudioTested] = useState(false);
  const [volume, setVolume] = useState(70);
  const [isRecordingVoice, setIsRecordingVoice] = useState(false);
  const [voiceRecorded, setVoiceRecorded] = useState(false);
  const [voiceSeconds, setVoiceSeconds] = useState(0);
  const [cameraReady, setCameraReady] = useState(false);
  const [cameraError, setCameraError] = useState("");
  const [micError, setMicError] = useState("");
  const [photoUploading, setPhotoUploading] = useState(false);
  const [voiceUploading, setVoiceUploading] = useState(false);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const camStreamRef = useRef<MediaStream | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const micStreamRef = useRef<MediaStream | null>(null);

  // Step 3: Consent State
  const [consentAgreed, setConsentAgreed] = useState(false);
  const [consentSaving, setConsentSaving] = useState(false);
  const [consentError, setConsentError] = useState("");

  // Step 4: Assessment State (keyed by question index)
  const [questionIndex, setQuestionIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [answerSaveError, setAnswerSaveError] = useState("");

  // Step 5: Done Countdown
  const [countdown, setCountdown] = useState(30);

  /** Restore local progress from the server (resume after reload / PIN entry). */
  const restoreProgress = useCallback((p: StationProgress) => {
    setPhotoCaptured(p.photo);
    setVoiceRecorded(p.voice);
    if (p.photo && p.voice) setAudioTested(true);
    setConsentAgreed(p.consent);
    const restored: Record<number, string> = {};
    QUESTIONS.forEach((q, idx) => {
      if (p.answers[q.id]) restored[idx] = p.answers[q.id];
    });
    setAnswers(restored);
    const firstUnanswered = QUESTIONS.findIndex((_, idx) => !restored[idx]);
    setQuestionIndex(firstUnanswered === -1 ? QUESTIONS.length - 1 : firstUnanswered);
  }, []);

  const applySession = useCallback(
    (data: SessionPayload) => {
      setActiveSession(data);
      if (data.officer) setOfficer(data.officer);
      const before = stepRef.current;
      const { step, ended } = reconcileStep(before, data);
      if (ended) {
        setSessionEnded(true);
        return;
      }
      if (step !== before) {
        if (data.progress) restoreProgress(data.progress);
        setCurrentStep(step);
      }
    },
    [restoreProgress, setCurrentStep]
  );

  const checkSession = useCallback(async () => {
    try {
      const res = await fetch("/api/officer-station/session", { cache: "no-store" });
      const data: SessionPayload = await res.json();
      setLoadError(res.ok ? "" : data.error || "Server error");
      applySession(data);
    } catch {
      setLoadError("Unable to reach the Alethia server. Please notify the proctor.");
    }
  }, [applySession]);

  // Poll the session. Polling never moves the officer backward (see reconcileStep);
  // it stops once the assessment is submitted or the session has ended.
  useEffect(() => {
    if (currentStep === 5 || sessionEnded) return;
    const first = setTimeout(checkSession, 0);
    const interval = setInterval(checkSession, POLL_MS);
    return () => {
      clearTimeout(first);
      clearInterval(interval);
    };
  }, [checkSession, currentStep === 5, sessionEnded]); // eslint-disable-line react-hooks/exhaustive-deps

  const activeOfficer = officer
    ? {
        name: officer.full_name as string,
        rank: officer.rank as string,
        badge: officer.service_no as string,
        unit: officer.unit as string,
        agency: (officer.agencies?.name as string | undefined) ?? "",
      }
    : null;

  const workstationInfo = activeSession?.workstation;
  const headerSubtitle = workstationInfo
    ? `${workstationInfo.centerName ? `${workstationInfo.centerName} · ` : ""}${workstationInfo.label}`
    : null;

  // ---- Camera ----
  const stopCamera = useCallback(() => {
    camStreamRef.current?.getTracks().forEach((t) => t.stop());
    camStreamRef.current = null;
    setCameraReady(false);
  }, []);

  const startCamera = useCallback(async () => {
    setCameraError("");
    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraError("This browser does not support camera capture. Use an up-to-date Chrome or Edge.");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: { ideal: 640 }, height: { ideal: 480 }, facingMode: "user" },
        audio: false,
      });
      camStreamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play().catch(() => {});
      }
      setCameraReady(true);
    } catch (err) {
      setCameraError(mediaErrorMessage(err, "camera"));
    }
  }, []);

  // Open the camera while step 2 needs a photo; always release devices on exit.
  useEffect(() => {
    if (currentStep !== 2 || photoCaptured) return;
    const t = setTimeout(startCamera, 0);
    return () => {
      clearTimeout(t);
      stopCamera();
    };
  }, [currentStep, photoCaptured, startCamera, stopCamera]);

  useEffect(
    () => () => {
      camStreamRef.current?.getTracks().forEach((t) => t.stop());
      micStreamRef.current?.getTracks().forEach((t) => t.stop());
    },
    []
  );

  const handleCapturePhoto = async () => {
    const video = videoRef.current;
    if (!video || !cameraReady || !video.videoWidth) {
      setCameraError("Camera is not ready yet.");
      return;
    }
    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    canvas.getContext("2d")?.drawImage(video, 0, 0);
    const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/jpeg", 0.9));
    if (!blob) {
      setCameraError("Could not capture an image from the camera.");
      return;
    }
    setPhotoUploading(true);
    setCameraError("");
    try {
      await uploadMedia("photo", blob, "photo.jpg");
      setPhotoPreview(canvas.toDataURL("image/jpeg", 0.6));
      setPhotoCaptured(true);
      stopCamera();
    } catch (err) {
      setCameraError(`Photo upload failed: ${(err as Error).message}`);
    } finally {
      setPhotoUploading(false);
    }
  };

  const handleRetakePhoto = () => {
    setPhotoCaptured(false);
    setPhotoPreview(null);
  };

  // ---- Headset test tone ----
  const handleTestAudio = async () => {
    try {
      const Ctx = window.AudioContext || (window as any).webkitAudioContext;
      const ctx: AudioContext = new Ctx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.frequency.value = 440;
      gain.gain.value = (volume / 100) * 0.3;
      osc.connect(gain).connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 1);
      osc.onended = () => ctx.close();
    } catch {
      // Tone playback is best-effort; the officer confirms they heard it.
    }
    setAudioTested(true);
  };

  // ---- Voice recording ----
  const MIN_VOICE_SECONDS = 3;

  const handleToggleVoiceRecording = async () => {
    if (isRecordingVoice) {
      recorderRef.current?.stop();
      return;
    }
    setMicError("");
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
      setMicError("This browser does not support audio recording. Use an up-to-date Chrome or Edge.");
      return;
    }
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
    } catch (err) {
      setMicError(mediaErrorMessage(err, "microphone"));
      return;
    }
    micStreamRef.current = stream;
    // Storage accepts audio/webm only; Chrome and Edge record it natively.
    const mimeType = ["audio/webm;codecs=opus", "audio/webm"].find((t) => MediaRecorder.isTypeSupported(t));
    if (!mimeType) {
      stream.getTracks().forEach((t) => t.stop());
      micStreamRef.current = null;
      setMicError("This browser cannot record in the required format (WebM audio). Please use Google Chrome or Microsoft Edge on this workstation.");
      return;
    }
    const recorder = new MediaRecorder(stream, { mimeType });
    const chunks: Blob[] = [];
    const startedAt = Date.now();
    recorder.ondataavailable = (e) => e.data.size && chunks.push(e.data);
    recorder.onstop = async () => {
      stream.getTracks().forEach((t) => t.stop());
      micStreamRef.current = null;
      setIsRecordingVoice(false);
      const seconds = (Date.now() - startedAt) / 1000;
      if (seconds < MIN_VOICE_SECONDS) {
        setMicError(`Recording too short. Please read the full prompt (at least ${MIN_VOICE_SECONDS} seconds).`);
        return;
      }
      setVoiceUploading(true);
      try {
        await uploadMedia("voice", new Blob(chunks, { type: "audio/webm" }), "voice.webm");
        setVoiceRecorded(true);
      } catch (err) {
        setMicError(`Voice upload failed: ${(err as Error).message}`);
      } finally {
        setVoiceUploading(false);
      }
    };
    recorderRef.current = recorder;
    recorder.start(250);
    setVoiceSeconds(0);
    setIsRecordingVoice(true);
  };

  // Voice recording timer
  useEffect(() => {
    let timer: NodeJS.Timeout;
    if (isRecordingVoice) {
      timer = setInterval(() => setVoiceSeconds((s) => s + 1), 1000);
    }
    return () => clearInterval(timer);
  }, [isRecordingVoice]);

  // Done screen countdown timer
  useEffect(() => {
    let timer: NodeJS.Timeout;
    if (currentStep === 5 && countdown > 0) {
      timer = setInterval(() => setCountdown((c) => c - 1), 1000);
    }
    return () => clearInterval(timer);
  }, [currentStep, countdown]);

  // Determine what is missing for Step 2 (photo/voice only count once the server confirmed the upload)
  const getStep2MissingText = () => {
    if (photoUploading) return "Uploading photo…";
    if (voiceUploading) return "Uploading voice sample…";
    if (isRecordingVoice) return "Finish the voice recording to continue";
    if (!photoCaptured) return "Capture photo to continue";
    if (!audioTested) return "Complete headset audio test to continue";
    if (!voiceRecorded) return "Record voice prompt to continue";
    return "";
  };

  const step2Missing = getStep2MissingText();

  // Handle PIN input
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
      fetch("/api/officer-station/verify-pin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pin: fullPin }),
      })
        .then((res) => res.json())
        .then((data) => {
          if (data.success) {
            // The station token cookie is now set; load progress and move forward (or resume).
            checkSession();
          } else if (data.locked) {
            setStationLocked(true);
          } else {
            const nextAttempts = pinAttempts + 1;
            setPinAttempts(nextAttempts);
            setPinError(data.error || "Invalid PIN. Please try again.");
            setPin(["", "", "", "", "", ""]);
            document.getElementById("pin-box-0")?.focus();
          }
        })
        .catch(() => {
          setPinError("Unable to verify PIN. Please check your connection and try again.");
          setPin(["", "", "", "", "", ""]);
          document.getElementById("pin-box-0")?.focus();
        });
    }
  };

  const handleBeginAssessment = async () => {
    if (!consentAgreed || consentSaving) return;
    setConsentSaving(true);
    setConsentError("");
    try {
      const res = await fetch("/api/officer-station/consent", { method: "POST" });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) throw new Error(data.error || `Request failed (${res.status})`);
      setCurrentStep(4);
    } catch (err) {
      setConsentError(`Consent could not be recorded: ${(err as Error).message}`);
    } finally {
      setConsentSaving(false);
    }
  };

  const handleSelectAnswer = (option: string) => {
    const idx = questionIndex;
    setAnswers((prev) => ({ ...prev, [idx]: option }));
    fetch("/api/officer-station/responses", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ questionId: QUESTIONS[idx].id, answer: option }),
    })
      .then(async (res) => {
        if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error || "save failed");
        setAnswerSaveError("");
      })
      .catch(() =>
        setAnswerSaveError("Your last answer could not be saved to the server. It will be sent again on submit.")
      );
  };

  const handleNextQuestion = () => {
    if (questionIndex < QUESTIONS.length - 1) {
      setQuestionIndex((prev) => prev + 1);
    } else {
      if (!activeOfficer || submitting) return;
      const formattedAnswers = QUESTIONS.map((q, idx) => ({
        questionId: q.id,
        answer: answers[idx],
      }));
      if (formattedAnswers.some((a) => !a.answer)) {
        setSubmitError("Please answer every question before submitting.");
        return;
      }
      setSubmitting(true);
      setSubmitError("");
      fetch("/api/officer-station/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ answers: formattedAnswers }),
      })
        .then(async (res) => {
          const data = await res.json().catch(() => ({}));
          if (!res.ok || !data.success) throw new Error(data.error || "Submission failed");
          setCurrentStep(5);
        })
        .catch((err: Error) =>
          setSubmitError(`${err.message}. Your assessment has not been submitted — please notify the proctor.`)
        )
        .finally(() => setSubmitting(false));
    }
  };

  const handlePrevQuestion = () => {
    if (questionIndex > 0) {
      setQuestionIndex((prev) => prev - 1);
    }
  };

  return (
    <div className="min-h-screen bg-[#0d1210] text-[#F8F9FA] flex flex-col font-sans selection:bg-[#1B7339] selection:text-white">
      {/* Station Top Bar */}
      <header className="border-b border-[#ffffff14] bg-[#121814] sticky top-0 z-40">
        <div className="max-w-[1240px] mx-auto px-4 sm:px-6 py-3 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <Image
              src="/ALETHIA.png"
              alt="Alethia"
              width={28}
              height={28}
              className="h-7 w-auto object-contain rounded-[2px]"
            />
            <div className="leading-tight">
              <span className="font-heading font-bold text-[16px] tracking-[0.12em] text-white">
                ALETHIA
              </span>
              {headerSubtitle && (
                <span className="text-[10px] tracking-[0.06em] text-[#8a908c] block">
                  {headerSubtitle}
                </span>
              )}
            </div>
          </div>

          {/* Shortened single-line steps: "1 PIN · 2 Identity · 3 Consent · 4 Assessment · 5 Done" */}
          <div className="hidden md:flex items-center gap-2 text-[12px] font-medium text-[#8a908c]">
            <span className={currentStep === 1 ? "text-white font-bold" : currentStep > 1 ? "text-[#5fd18a]" : ""}>
              1 PIN
            </span>
            <span>&middot;</span>
            <span className={currentStep === 2 ? "text-white font-bold" : currentStep > 2 ? "text-[#5fd18a]" : ""}>
              2 Identity
            </span>
            <span>&middot;</span>
            <span className={currentStep === 3 ? "text-white font-bold" : currentStep > 3 ? "text-[#5fd18a]" : ""}>
              3 Consent
            </span>
            <span>&middot;</span>
            <span className={currentStep === 4 ? "text-white font-bold" : currentStep > 4 ? "text-[#5fd18a]" : ""}>
              4 Assessment
            </span>
            <span>&middot;</span>
            <span className={currentStep === 5 ? "text-white font-bold text-[#5fd18a]" : ""}>
              5 Done
            </span>
          </div>

          <div className="flex items-center gap-3 text-[11.5px] text-[#8a908c]">
            <span className="hidden sm:flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-[#5fd18a] animate-pulse" />
              Proctored Workstation
            </span>
            <Link
              href="/proctor"
              className="px-2.5 py-1 bg-transparent hover:bg-white/5 border border-[#ffffff20] text-[#8a908c] hover:text-white rounded-[2px] text-[11px] font-semibold transition-colors"
            >
              Exit Station
            </Link>
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col justify-center items-center p-4 sm:p-6 max-w-[960px] w-full mx-auto">
        {loadError && (
          <div role="alert" className="w-full max-w-xl mb-4 p-3 border border-[#b83a2f66] bg-[#b83a2f1a] text-[#ff9b91] text-[13px] rounded-[2px]">
            {loadError}
          </div>
        )}
        {sessionEnded && (
          <div role="alert" className="w-full max-w-md text-center py-12 px-6 border border-[#b8791f66] bg-[#121814] rounded-[2px] space-y-3">
            <h2 className="font-heading font-bold text-xl sm:text-2xl text-white">This session has ended</h2>
            <p className="text-[13px] text-[#c9b48f] leading-relaxed">
              The proctor has reset or closed this assessment session. Please report to the proctor desk.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-4 py-2 text-[12.5px] font-semibold text-white bg-[#1B7339] rounded-[2px] cursor-pointer"
            >
              Return to station start
            </button>
          </div>
        )}
        {!sessionEnded && (<>
        {/* ======================================================== */}
        {/* STEP 1: UNREGISTERED / WAITING / PIN ENTRY               */}
        {/* ======================================================== */}
        {currentStep === 1 && (
          <div className="w-full max-w-md text-center py-8">
            {activeSession && activeSession.registered === false ? (
              <div className="py-12 px-6 border border-[#b83a2f66] bg-[#121814] rounded-[2px] text-center space-y-4">
                <div className="w-12 h-12 rounded-full border border-[#b83a2f66] bg-[#b83a2f1a] flex items-center justify-center mx-auto text-[#f87171]">
                  <span className="w-3 h-3 rounded-full bg-[#f87171]" />
                </div>
                <h2 className="font-heading font-bold text-xl sm:text-2xl text-white">
                  This computer is not registered as a workstation.
                </h2>
                <p className="text-[13px] text-[#d6b0ac] leading-relaxed max-w-sm mx-auto">
                  A proctor must register this PC from the Proctor Portal before it can be used for assessments.
                </p>
                <div className="pt-2">
                  <span className="inline-flex items-center gap-2 text-[11.5px] text-[#8a908c]">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#f87171]" />
                    Registration token missing
                  </span>
                </div>
              </div>
            ) : activeSession?.status === "expired" ? (
              <div className="py-12 px-6 border border-[#b8791f66] bg-[#121814] rounded-[2px] text-center space-y-3">
                <h2 className="font-heading font-bold text-xl sm:text-2xl text-white">Access PIN expired</h2>
                <p className="text-[13px] text-[#c9b48f] leading-relaxed max-w-sm mx-auto">
                  This PIN is no longer valid. Please ask the proctor to issue a new PIN for this workstation.
                </p>
              </div>
            ) : activeSession?.status === "token_missing" ? (
              <div className="py-12 px-6 border border-[#b8791f66] bg-[#121814] rounded-[2px] text-center space-y-3">
                <h2 className="font-heading font-bold text-xl sm:text-2xl text-white">Session in progress on another browser</h2>
                <p className="text-[13px] text-[#c9b48f] leading-relaxed max-w-sm mx-auto">
                  An assessment on this workstation was unlocked from a different browser window. Please ask the proctor to reset this workstation.
                </p>
              </div>
            ) : !activeSession?.hasSession ? (
              <div className="py-12 px-6 border border-[#ffffff14] bg-[#121814] rounded-[2px] text-center space-y-4">
                <div className="w-12 h-12 rounded-full border border-[#ffffff20] bg-white/5 flex items-center justify-center mx-auto text-[#8a908c]">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#eab308] animate-pulse" />
                </div>
                <h2 className="font-heading font-bold text-xl sm:text-2xl text-white">
                  Waiting for proctor assignment
                </h2>
                <p className="text-[13px] text-[#8a908c] leading-relaxed max-w-sm mx-auto">
                  Please report to the proctor desk with your service credentials. Once an assessment is assigned to this workstation, the PIN prompt will appear automatically.
                </p>
                <div className="pt-2">
                  <span className="inline-flex items-center gap-2 text-[11.5px] text-[#5c635e]">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#5fd18a]" />
                    Station online &amp; ready
                  </span>
                </div>
              </div>
            ) : (
              <>
                <div className="inline-flex items-center gap-2 border border-[#1B733966] bg-[#1B73391a] px-3 py-1 rounded-[2px] text-[11px] font-semibold tracking-[0.1em] text-[#5fd18a] uppercase mb-4">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#5fd18a]" />
                  Step 1 of 5 &middot; PIN Authorization
                </div>

                <h1 className="font-heading font-bold text-2xl sm:text-3xl text-white">
                  Step 1 of 5: Enter Station PIN
                </h1>
                <p className="text-[13.5px] text-[#8a908c] mt-2 leading-relaxed">
                  Enter the 6-digit activation PIN issued by your center proctor to begin this assessment.
                </p>

                {/* Instruction Box without Emoji */}
                <div className="mt-5 p-3 bg-[#18201a] border border-[#ffffff14] rounded-[2px] text-[12.5px] text-[#a7ada9] text-left">
                  <strong className="text-white">Instruction:</strong> Type your 6-digit PIN into the boxes below to unlock this station.
                </div>

                {stationLocked && (
                  <div className="mt-4 p-3.5 bg-[#b83a2f1a] border border-[#b83a2f66] rounded-[2px] text-left">
                    <div className="font-semibold text-[13px] text-[#f87171]">Station Locked</div>
                    <p className="text-[12px] text-[#d6b0ac] mt-1 mb-0">
                      Three consecutive incorrect attempts. Please call your proctor to reset this workstation.
                    </p>
                  </div>
                )}

                {/* 6-Digit PIN Boxes */}
                <div className="flex gap-2 sm:gap-3 justify-center mt-6">
                  {pin.map((digit, idx) => (
                    <input
                      key={idx}
                      id={`pin-box-${idx}`}
                      type="text"
                      disabled={stationLocked}
                      maxLength={1}
                      value={digit}
                      onChange={(e) => handlePinInput(idx, e.target.value)}
                      className="w-11 h-14 sm:w-13 sm:h-16 text-center bg-[#121814] text-white border border-[#ffffff26] rounded-[2px] font-heading font-bold text-xl sm:text-2xl focus:outline-none focus:border-[#5fd18a]"
                    />
                  ))}
                </div>

                {pinError && (
                  <div className="mt-3 text-[12.5px] text-[#f87171]">{pinError}</div>
                )}

                <div className="mt-6">
                  <button
                    type="button"
                    onClick={() => alert("Please raise your hand and stay seated. The proctor will come to your workstation.")}
                    className="text-[12.5px] text-[#8a908c] hover:text-white border border-[#ffffff20] px-4 py-2 rounded-[2px] transition-colors cursor-pointer"
                  >
                    Need help?
                  </button>
                </div>
              </>
            )}
          </div>
        )}

        {/* ======================================================== */}
        {/* STEP 2: IDENTITY & AUDIO CHECK                           */}
        {/* ======================================================== */}
        {currentStep === 2 && (
          <div className="w-full max-w-3xl py-6">
            <div className="inline-flex items-center gap-2 border border-[#1B733966] bg-[#1B73391a] px-3 py-1 rounded-[2px] text-[11px] font-semibold tracking-[0.1em] text-[#5fd18a] uppercase mb-3">
              Step 2 of 5 &middot; Verification
            </div>

            <h1 className="font-heading font-bold text-2xl sm:text-3xl text-white">
              Step 2 of 5: Confirm Identity &amp; Audio Check
            </h1>
            <p className="text-[13.5px] text-[#8a908c] mt-1.5 leading-relaxed">
              Verify your service credentials, confirm headset audio output, and capture your identity photo and voice sample.
            </p>

            <div className="mt-4 p-3 bg-[#18201a] border border-[#ffffff14] rounded-[2px] text-[12.5px] text-[#a7ada9]">
              <strong className="text-white">Instruction:</strong> Confirm your service details on the left, then capture your station photo, test your headset audio, and record your voice prompt on the right.
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-6 mt-6">
              {/* Left Column: Officer Details & Photo */}
              <div className="md:col-span-5 bg-[#121814] border border-[#ffffff14] p-5 rounded-[2px] space-y-4">
                <div className="aspect-[4/3] rounded-[2px] bg-[#18201a] border border-[#ffffff14] relative overflow-hidden flex flex-col items-center justify-center text-center">
                  {photoCaptured ? (
                    <>
                      {photoPreview && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={photoPreview} alt="Captured identity photo" className="absolute inset-0 w-full h-full object-cover opacity-60" />
                      )}
                      <div className="relative space-y-2 p-4">
                        <div className="w-10 h-10 rounded-full bg-[#1B7339]/40 border border-[#1B7339] flex items-center justify-center mx-auto text-[#5fd18a] font-bold">
                          ✓
                        </div>
                        <div className="text-[12px] font-semibold text-white">Identity Photo Uploaded</div>
                        <button
                          type="button"
                          onClick={handleRetakePhoto}
                          className="text-[11px] text-[#c5c9c6] underline cursor-pointer bg-transparent border-none"
                        >
                          Retake photo
                        </button>
                      </div>
                    </>
                  ) : (
                    <>
                      <video
                        ref={videoRef}
                        muted
                        playsInline
                        className={`absolute inset-0 w-full h-full object-cover ${cameraReady ? "" : "hidden"}`}
                      />
                      {cameraError ? (
                        <div role="alert" className="relative p-4 space-y-3">
                          <div className="text-[12px] text-[#f87171] leading-relaxed">{cameraError}</div>
                          <button
                            type="button"
                            onClick={startCamera}
                            className="px-3.5 py-1.5 text-[12px] font-semibold text-white bg-[#18201a] border border-[#ffffff30] rounded-[2px] cursor-pointer"
                          >
                            Retry
                          </button>
                        </div>
                      ) : !cameraReady ? (
                        <div className="relative text-[11px] text-[#8a908c] uppercase tracking-wider font-semibold">
                          Starting camera…
                        </div>
                      ) : null}
                      {cameraReady && (
                        <button
                          type="button"
                          onClick={handleCapturePhoto}
                          disabled={photoUploading}
                          className="absolute bottom-3 left-1/2 -translate-x-1/2 px-3.5 py-1.5 text-[12px] font-semibold text-white bg-[#1B7339] hover:bg-[#12562b] disabled:opacity-60 rounded-[2px] transition-colors cursor-pointer"
                        >
                          {photoUploading ? "Uploading…" : "Capture Photo"}
                        </button>
                      )}
                    </>
                  )}
                </div>

                <div className="space-y-2.5 text-[13px] border-t border-[#ffffff0f] pt-4">
                  <div>
                    <span className="text-[10.5px] uppercase font-bold text-[#8a908c] block">Full Name</span>
                    <span className="font-semibold text-white">{activeOfficer?.name}</span>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <span className="text-[10.5px] uppercase font-bold text-[#8a908c] block">Rank</span>
                      <span className="text-[#c5c9c6]">{activeOfficer?.rank}</span>
                    </div>
                    <div>
                      <span className="text-[10.5px] uppercase font-bold text-[#8a908c] block">Badge No.</span>
                      <span className="font-mono text-[#5fd18a]">{activeOfficer?.badge}</span>
                    </div>
                  </div>
                  <div>
                    <span className="text-[10.5px] uppercase font-bold text-[#8a908c] block">Agency &amp; Unit</span>
                    <span className="text-[#c5c9c6]">{activeOfficer?.unit}{activeOfficer?.agency ? ` (${activeOfficer.agency})` : ""}</span>
                  </div>
                </div>
              </div>

              {/* Right Column: Audio & Voice Check */}
              <div className="md:col-span-7 space-y-4">
                {/* 1. Headset Audio Check */}
                <div className="bg-[#121814] border border-[#ffffff14] p-5 rounded-[2px]">
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-heading font-semibold text-[15px] text-white">
                      1. Headset Audio Check
                    </span>
                    {audioTested && (
                      <span className="text-[11.5px] font-semibold text-[#5fd18a]">✓ Verified</span>
                    )}
                  </div>
                  <p className="text-[12.5px] text-[#8a908c] mb-3">
                    Ensure your noise-cancelling USB headset is plugged in and adjusted comfortably.
                  </p>
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={handleTestAudio}
                      className="px-4 py-2 text-[12.5px] font-semibold text-white bg-[#18201a] border border-[#ffffff20] hover:border-white rounded-[2px] transition-colors cursor-pointer"
                    >
                      ▶ Play Test Tone
                    </button>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={volume}
                      onChange={(e) => setVolume(+e.target.value)}
                      className="flex-1 accent-[#1B7339]"
                    />
                    <span className="text-[12px] font-mono text-[#8a908c] w-8 text-right">{volume}%</span>
                  </div>
                </div>

                {/* 2. Spoken Voice Verification Prompt */}
                <div className="bg-[#121814] border border-[#ffffff14] p-5 rounded-[2px]">
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-heading font-semibold text-[15px] text-white">
                      2. Spoken Voice Verification Prompt
                    </span>
                    {voiceRecorded && (
                      <span className="text-[11.5px] font-semibold text-[#5fd18a]">✓ Sample Recorded</span>
                    )}
                  </div>
                  <p className="text-[12px] text-[#8a908c] mb-3">
                    Please read the prompt aloud into your headset microphone:
                  </p>
                  <div className="bg-[#18201a] border border-[#ffffff10] p-3 rounded-[2px] text-[12.5px] text-[#dcdfdc] italic mb-3">
                    &ldquo;I, {activeOfficer?.name}, service number {activeOfficer?.badge}, hereby confirm my identity and verify that I am undertaking this evaluation in person.&rdquo;
                  </div>

                  <div className="flex items-center justify-between">
                    <button
                      type="button"
                      onClick={handleToggleVoiceRecording}
                      disabled={voiceUploading}
                      className={`px-4 py-2 text-[12.5px] font-semibold rounded-[2px] transition-colors cursor-pointer ${
                        isRecordingVoice
                          ? "bg-[#b83a2f] text-white animate-pulse"
                          : voiceRecorded
                          ? "bg-[#18201a] border border-[#ffffff20] text-white"
                          : "bg-[#1B7339] text-white hover:bg-[#12562b]"
                      }`}
                    >
                      {isRecordingVoice
                        ? `Recording (${String(Math.floor(voiceSeconds / 60)).padStart(2, "0")}:${String(voiceSeconds % 60).padStart(2, "0")}) - Click to Finish`
                        : voiceUploading
                        ? "Uploading…"
                        : voiceRecorded
                        ? "Re-record Voice Prompt"
                        : "Start Voice Recording"}
                    </button>
                  </div>
                  {micError && (
                    <div role="alert" className="mt-3 p-2.5 border border-[#b83a2f66] bg-[#b83a2f1a] text-[#ff9b91] text-[12px] rounded-[2px]">
                      {micError}
                    </div>
                  )}
                </div>

                {/* Continue Button with clear feedback on missing requirements */}
                <div className="pt-2">
                  <button
                    type="button"
                    disabled={Boolean(step2Missing)}
                    onClick={() => setCurrentStep(3)}
                    className="w-full py-3 text-[14px] font-semibold text-white bg-[#1B7339] hover:bg-[#12562b] disabled:opacity-50 disabled:cursor-not-allowed rounded-[2px] transition-colors cursor-pointer"
                  >
                    {step2Missing ? step2Missing : "Continue to Consent (Step 3 of 5) →"}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ======================================================== */}
        {/* STEP 3: CONSENT                                          */}
        {/* ======================================================== */}
        {currentStep === 3 && (
          <div className="w-full max-w-2xl py-6">
            <div className="inline-flex items-center gap-2 border border-[#1B733966] bg-[#1B73391a] px-3 py-1 rounded-[2px] text-[11px] font-semibold tracking-[0.1em] text-[#5fd18a] uppercase mb-3">
              Step 3 of 5 &middot; Protocol Terms
            </div>

            <h1 className="font-heading font-bold text-2xl sm:text-3xl text-white">
              Step 3 of 5: Clinical Governance &amp; Consent
            </h1>
            <p className="text-[13.5px] text-[#8a908c] mt-1.5 leading-relaxed">
              Please review the assessment terms and data protection safeguards before commencing questions.
            </p>

            <div className="mt-4 p-3 bg-[#18201a] border border-[#ffffff14] rounded-[2px] text-[12.5px] text-[#a7ada9]">
              <strong className="text-white">Instruction:</strong> Review the safeguards below and check the agreement box to proceed to your evaluation.
            </div>

            <div className="mt-6 bg-[#121814] border border-[#ffffff14] p-5 sm:p-6 rounded-[2px] space-y-4 text-[13px] text-[#c5c9c6] leading-relaxed">
              {CONSENT_POINTS.map((pt, idx) => (
                <div key={idx} className="flex gap-3 items-start">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#1B7339] mt-2 shrink-0" />
                  <p className="mb-0">{pt}</p>
                </div>
              ))}
            </div>

            {/* Agreement Checkbox */}
            <div className="mt-6 p-4 bg-[#121814] border border-[#ffffff14] rounded-[2px] flex items-center gap-3">
              <input
                id="consent-check"
                type="checkbox"
                checked={consentAgreed}
                onChange={(e) => setConsentAgreed(e.target.checked)}
                className="w-4 h-4 accent-[#1B7339] cursor-pointer"
              />
              <label htmlFor="consent-check" className="text-[13px] text-white font-medium cursor-pointer">
                I have read and understood the assessment terms above. I consent to proceed with this evaluation.
              </label>
            </div>

            <div className="mt-6 flex justify-between gap-4">
              <button
                type="button"
                onClick={() => setCurrentStep(2)}
                className="px-5 py-2.5 text-[13px] font-semibold text-[#8a908c] hover:text-white border border-[#ffffff20] rounded-[2px] cursor-pointer"
              >
                ← Back
              </button>
              <button
                type="button"
                disabled={!consentAgreed || consentSaving}
                onClick={handleBeginAssessment}
                className="px-6 py-2.5 text-[13.5px] font-semibold text-white bg-[#1B7339] hover:bg-[#12562b] disabled:opacity-40 disabled:cursor-not-allowed rounded-[2px] transition-colors cursor-pointer"
              >
                {consentSaving ? "Saving…" : "Begin Assessment (Step 4 of 5) →"}
              </button>
            </div>
            {consentError && (
              <div role="alert" className="mt-4 p-3 border border-[#b83a2f66] bg-[#b83a2f1a] text-[#ff9b91] text-[13px] rounded-[2px]">
                {consentError}
              </div>
            )}
          </div>
        )}

        {/* ======================================================== */}
        {/* STEP 4: ASSESSMENT (ONE questionnaire, 20 questions max)  */}
        {/* ======================================================== */}
        {currentStep === 4 && (
          <div className="w-full max-w-2xl py-6">
            {/* Header with Progress Bar */}
            <div className="flex items-center justify-between gap-4 mb-2">
              <div className="inline-flex items-center gap-2 border border-[#1B733966] bg-[#1B73391a] px-3 py-1 rounded-[2px] text-[11px] font-semibold tracking-[0.1em] text-[#5fd18a] uppercase">
                Step 4 of 5 &middot; Psychometric Floor
              </div>
              <div className="font-mono text-[12px] text-[#5fd18a] font-bold">
                Question {questionIndex + 1} of {QUESTIONS.length}
              </div>
            </div>

            <h1 className="font-heading font-bold text-2xl text-white">
              Step 4 of 5: Psychological Assessment
            </h1>

            {/* Progress Bar */}
            <div className="w-full h-1.5 bg-[#ffffff14] rounded-full overflow-hidden mt-3 mb-6">
              <div
                className="h-full bg-[#1B7339] transition-all duration-300"
                style={{ width: `${((questionIndex + 1) / QUESTIONS.length) * 100}%` }}
              />
            </div>

            <div className="mb-6 p-3 bg-[#18201a] border border-[#ffffff14] rounded-[2px] text-[12.5px] text-[#a7ada9]">
              <strong className="text-white">Instruction:</strong> Read the statement below and select the option that best reflects your experience.
            </div>

            {/* Current Question Card (One question per screen) */}
            <div className="bg-[#121814] border border-[#ffffff14] p-6 sm:p-8 rounded-[3px] shadow-xl">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-[#8a908c] mb-2">
                Domain: {QUESTIONS[questionIndex].domain}
              </div>

              <h2 className="font-heading font-semibold text-lg sm:text-xl text-white leading-relaxed mb-8">
                &ldquo;{QUESTIONS[questionIndex].text}&rdquo;
              </h2>

              {/* 3 Response Buttons */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {LIKERT_OPTIONS.map((opt) => {
                  const isSelected = answers[questionIndex] === opt;
                  return (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => handleSelectAnswer(opt)}
                      className={`py-3.5 px-4 rounded-[2px] text-[14px] font-semibold transition-all cursor-pointer border ${
                        isSelected
                          ? "bg-[#1B7339] border-[#5fd18a] text-white shadow-lg shadow-[#1B7339]/20"
                          : "bg-[#18201a] border-[#ffffff20] text-[#c5c9c6] hover:border-white hover:text-white"
                      }`}
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Navigation Buttons using real arrows → */}
            <div className="mt-6 flex items-center justify-between gap-4">
              <button
                type="button"
                disabled={questionIndex === 0}
                onClick={handlePrevQuestion}
                className="px-4 py-2.5 text-[13px] font-semibold text-[#8a908c] hover:text-white border border-[#ffffff20] disabled:opacity-30 disabled:cursor-not-allowed rounded-[2px] cursor-pointer"
              >
                ← Previous Question
              </button>

              <button
                type="button"
                disabled={!answers[questionIndex] || submitting}
                onClick={handleNextQuestion}
                className="px-6 py-2.5 text-[13.5px] font-semibold text-white bg-[#1B7339] hover:bg-[#12562b] disabled:opacity-40 disabled:cursor-not-allowed rounded-[2px] transition-colors cursor-pointer"
              >
                {questionIndex === QUESTIONS.length - 1
                  ? submitting
                    ? "Submitting…"
                    : "Submit Assessment →"
                  : "Next Question →"}
              </button>
            </div>
            {answerSaveError && !submitError && (
              <div role="status" className="mt-4 p-3 border border-[#b8791f66] bg-[#b8791f1a] text-[#fbbf24] text-[12.5px] rounded-[2px]">
                {answerSaveError}
              </div>
            )}
            {submitError && (
              <div role="alert" className="mt-4 p-3 border border-[#b83a2f66] bg-[#b83a2f1a] text-[#ff9b91] text-[13px] rounded-[2px]">
                {submitError}
              </div>
            )}
          </div>
        )}

        {/* ======================================================== */}
        {/* STEP 5: DONE                                             */}
        {/* ======================================================== */}
        {currentStep === 5 && (
          <div className="w-full max-w-md text-center py-10">
            <div className="w-16 h-16 rounded-full bg-[#1B7339]/20 border-2 border-[#1B7339] flex items-center justify-center mx-auto mb-5 text-[#5fd18a] text-2xl font-bold">
              ✓
            </div>

            <div className="inline-flex items-center gap-2 border border-[#1B733966] bg-[#1B73391a] px-3 py-1 rounded-[2px] text-[11px] font-semibold tracking-[0.1em] text-[#5fd18a] uppercase mb-3">
              Step 5 of 5 &middot; Submission Complete
            </div>

            <h1 className="font-heading font-bold text-2xl sm:text-3xl text-white">
              Assessment submitted. Please return to your proctor.
            </h1>

            <p className="text-[14px] text-[#a7ada9] mt-3 leading-relaxed">
              Your questionnaire responses, verified photo, and voice verification sample have been encrypted and submitted to the clinical review pool.
            </p>

            <div className="mt-6 p-4 bg-[#121814] border border-[#ffffff14] rounded-[2px] text-left text-[12.5px] text-[#8a908c] space-y-2">
              <div className="flex justify-between">
                <span>Officer Name:</span>
                <span className="text-white font-medium">{activeOfficer?.name}</span>
              </div>
              <div className="flex justify-between">
                <span>Service Number:</span>
                <span className="font-mono text-[#5fd18a]">{activeOfficer?.badge}</span>
              </div>
              <div className="flex justify-between">
                <span>Assigned Station:</span>
                <span className="text-white">{workstationInfo?.label ?? "—"}</span>
              </div>
              <div className="flex justify-between">
                <span>Status:</span>
                <span className="text-[#5fd18a] font-semibold">Submitted &middot; Awaiting Review</span>
              </div>
            </div>

            <div className="mt-8">
              <Link
                href="/proctor"
                className="inline-block px-6 py-2.5 text-[13px] font-semibold text-white bg-[#18201a] border border-[#ffffff20] hover:border-white rounded-[2px] transition-colors"
              >
                Return to Proctor Intake Hall
              </Link>
            </div>

            <div className="text-[11px] text-[#5c635e] mt-4">
              Station auto-resetting in {countdown}s
            </div>
          </div>
        )}
        </>)}
      </main>
    </div>
  );
}

export default function OfficerStationPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#0d1210] text-[#8a908c] flex items-center justify-center text-sm">
          Loading Station Node...
        </div>
      }
    >
      <StationContent />
    </Suspense>
  );
}
