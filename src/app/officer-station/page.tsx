"use client";

import Image from "next/image";
import { useCallback, useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { api, VoicePlayer } from "@/components/ui";

// Token from a correct PIN. Kept in memory only, so a reload always asks for the PIN again.
let unlockToken: string | null = null;
function stationApi<T = Record<string, unknown>>(url: string, init: Parameters<typeof api>[1] = {}) {
  return api<T>(url, { ...init, headers: unlockToken ? { "x-station-unlock": unlockToken } : undefined });
}

type Test = {
  officer: { name: string; serviceNumber: string; rank: string };
  photoTaken: boolean;
  started: boolean;
  answers: Record<string, string>;
  recorded: number[];
  questions: { id: number; text: string }[];
  voicePrompts: { id: number; text: string }[];
};
type Station = { registered: false } | { registered: true; label: string; center: string; test: Test | null };

const STEPS = ["PIN", "Check", "Agree", "Questions", "Voice", "Done"];
const bigBtn = "w-full py-5 text-[22px] font-semibold rounded-[10px] cursor-pointer disabled:opacity-50 transition-colors";
const mainBtn = `${bigBtn} bg-[#1B7339] hover:bg-[#12562b] text-white`;
const plainBtn = `${bigBtn} bg-white border-2 border-[#c9cdca] hover:border-[#1B7339] text-[#121814]`;

async function upload(url: string, fields: Record<string, string | Blob>) {
  const fd = new FormData();
  for (const [k, v] of Object.entries(fields)) fd.append(k, v);
  return stationApi(url, { method: "POST", body: fd });
}

export default function OfficerStation() {
  const [station, setStation] = useState<Station | null>(null);
  const [loadError, setLoadError] = useState("");
  const [finished, setFinished] = useState(false);

  const refresh = useCallback(async () => {
    try {
      setStation(await stationApi<Station>("/api/station"));
      setLoadError("");
    } catch (e) {
      setLoadError((e as Error).message);
    }
  }, []);

  useEffect(() => {
    const first = setTimeout(refresh, 0);
    const t = setInterval(refresh, 15_000); // heartbeat so the proctor sees this station online
    return () => {
      clearTimeout(first);
      clearInterval(t);
    };
  }, [refresh]);

  // After "Thank you": count down 10 s, then back to the PIN screen for the next officer.
  const [countdown, setCountdown] = useState(10);
  useEffect(() => {
    if (!finished) return;
    const tick = setInterval(() => setCountdown((c) => Math.max(1, c - 1)), 1000);
    const done = setTimeout(() => {
      setFinished(false);
      setCountdown(10);
    }, 10_000);
    return () => {
      clearInterval(tick);
      clearTimeout(done);
    };
  }, [finished]);

  let body: ReactNode;
  let step = 0;
  if (!station) {
    body = loadError ? <Message title="Can't reach the server." text={loadError} action={<button className={mainBtn} onClick={refresh}>Try again</button>} /> : <Message title="Checking station…" />;
  } else if (!station.registered) {
    body = <Message title="This computer is not set up." text="Ask the proctor." />;
  } else if (finished) {
    step = 5;
    body = (
      <Message
        title="Thank you."
        text="You can leave the station."
        good
        action={
          <div className="space-y-3 pt-2">
            <p data-testid="countdown" className="text-[16px] text-[#9aa29d]">Next officer in {countdown}s</p>
          </div>
        }
      />
    );
  } else if (!station.test) {
    body = <PinStep onDone={refresh} />;
  } else if (!station.test.photoTaken) {
    step = 1;
    body = <ConfirmStep test={station.test} onDone={refresh} />;
  } else if (!station.test.started) {
    step = 2;
    body = <AgreeStep onDone={refresh} />;
  } else if (Object.keys(station.test.answers).length < station.test.questions.length) {
    step = 3;
    body = <QuestionStep test={station.test} onDone={refresh} />;
  } else {
    step = 4;
    body = <VoiceStep test={station.test} onDone={refresh} onFinished={() => { unlockToken = null; setFinished(true); refresh(); }} />;
  }

  return (
    <div className="min-h-screen bg-[#0d1210] text-white flex flex-col">
      <header className="px-5 py-3 flex items-center gap-3 border-b border-[#ffffff14]">
        <Image src="/ALETHIA.png" alt="" width={28} height={28} className="rounded-[3px]" />
        <span className="font-heading font-bold tracking-[0.14em]">ALETHIA</span>
        {station?.registered && (
          <span className="ml-auto text-[14px] text-[#5fd18a] font-semibold" data-testid="station-ready">
            ● Station ready · {station.label}
          </span>
        )}
<div className={station?.registered ? "" : "ml-auto"}><StaffExit /></div>
      </header>
      {station?.registered && (
        <ol className="flex justify-center gap-1.5 px-4 pt-5" aria-label="Steps">
          {STEPS.map((s, i) => (
            <li key={s} className={`text-[12px] sm:text-[13px] px-2.5 py-1 rounded-full ${i === step ? "bg-[#1B7339] text-white font-semibold" : i < step ? "text-[#5fd18a]" : "text-[#6a716c]"}`}>
              {i + 1}. {s}
            </li>
          ))}
        </ol>
      )}
      <main className="flex-1 flex items-start sm:items-center justify-center px-4 py-8">
        <div className="w-full max-w-[640px]">{body}</div>
      </main>
    </div>
  );
}

/**
 * Low-key exit for staff. Asks for the 6-digit staff exit code.
 * Deliberately NOT a login form: no <form>, no email field, no type="password", so browsers
 * never offer or autofill saved staff passwords here. Nobody is signed in.
 */
function StaffExit() {
  const [open, setOpen] = useState(false);
  const [code, setCode] = useState("");
  const [ok, setOk] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const close = () => {
    setOpen(false);
    setOk(false);
    setCode("");
    setError("");
  };
  const send = async (action: "staff-check" | "staff-exit") => {
    setBusy(true);
    setError("");
    try {
      await api(`/api/station/${action}`, { method: "POST", json: { code } });
      return true;
    } catch (e) {
      setError((e as Error).message);
      return false;
    } finally {
      setBusy(false);
    }
  };
  const field = "w-full text-[17px] px-3 py-3 bg-[#121814] border-2 border-[#ffffff33] rounded-[8px] text-white focus:outline-none focus:border-[#5fd18a]";

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="ml-3 text-[12px] text-[#6a716c] border border-[#ffffff1f] rounded-[4px] px-2 py-1 hover:text-[#c5c9c6] cursor-pointer"
      >
        Staff exit
      </button>
      {open && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center px-4" role="dialog" aria-modal="true" aria-label="Staff exit">
          <div className="w-full max-w-[400px] bg-[#1a211d] border border-[#ffffff26] rounded-[12px] p-6 space-y-4">
            {!ok ? (
              <div className="space-y-4">
                <h2 className="font-heading font-bold text-[22px]">Staff only. Enter your exit code.</h2>
                <input
                  id="staff-code"
                  name="station-exit-code"
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={6}
                  aria-label="Exit code"
                  data-lpignore="true"
                  data-1p-ignore
                  data-form-type="other"
                  className={field + " text-center font-mono text-[28px] tracking-[0.4em]"}
                  style={{ WebkitTextSecurity: "disc" } as CSSProperties}
                  value={code}
                  onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                  onKeyDown={async (e) => {
                    if (e.key === "Enter" && code.length === 6 && !busy && (await send("staff-check"))) setOk(true);
                  }}
                />
                <ErrorText text={error} />
                <button
                  disabled={busy}
                  className={mainBtn}
                  onClick={async () => {
                    if (code.length !== 6) return setError("The code has 6 numbers.");
                    if (await send("staff-check")) setOk(true);
                  }}
                >
                  {busy ? "Checking…" : "Unlock"}
                </button>
                <button type="button" onClick={close} className="w-full text-[16px] text-[#c5c9c6] underline cursor-pointer">Cancel</button>
              </div>
            ) : (
              <div className="space-y-4">
                <h2 className="font-heading font-bold text-[22px]">Leave the station?</h2>
                <p className="text-[16px] text-[#c5c9c6]">Any test in progress is saved.</p>
                <ErrorText text={error} />
                <button
                  disabled={busy}
                  className={mainBtn}
                  onClick={async () => {
                    if (await send("staff-exit")) {
                      unlockToken = null;
                      window.location.href = "/";
                    }
                  }}
                >
                  {busy ? "Leaving…" : "Go to homepage"}
                </button>
                <button onClick={close} className={`${bigBtn} border-2 border-[#ffffff33] text-white hover:bg-[#ffffff14]`}>Cancel</button>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}

function Message({ title, text, good, action }: { title: string; text?: string; good?: boolean; action?: ReactNode }) {
  return (
    <div className="text-center space-y-4">
      {good && <div className="text-[64px] text-[#5fd18a] leading-none">✓</div>}
      <h1 className="font-heading font-bold text-[32px] sm:text-[40px]">{title}</h1>
      {text && <p className="text-[22px] text-[#c5c9c6]">{text}</p>}
      {action}
    </div>
  );
}

function ErrorText({ text }: { text: string }) {
  return text ? (
    <p role="alert" className="text-[18px] text-[#ff8a80] font-medium text-center">
      {text}
    </p>
  ) : null;
}

/** Run an async step with busy + error state. */
function useStep() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const run = async (fn: () => Promise<unknown>) => {
    setBusy(true);
    setError("");
    try {
      await fn();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };
  return { busy, error, setError, run };
}

// 1. PIN
function PinStep({ onDone }: { onDone: () => Promise<void> }) {
  const [pin, setPin] = useState("");
  const { busy, error, run } = useStep();
  return (
    <form
      className="space-y-5 text-center"
      onSubmit={(e) => {
        e.preventDefault();
        run(async () => {
          const r = await api<{ token: string }>("/api/station/pin", { method: "POST", json: { pin } });
          unlockToken = r.token;
          await onDone();
        });
      }}
    >
      <h1 className="font-heading font-bold text-[34px]">Enter your PIN</h1>
      <p className="text-[20px] text-[#c5c9c6]">The proctor gave you 6 numbers.</p>
      <input
        aria-label="PIN"
        inputMode="numeric"
        autoComplete="off"
        maxLength={6}
        value={pin}
        onChange={(e) => setPin(e.target.value.replace(/\D/g, ""))}
        className="w-full max-w-[340px] text-center font-mono text-[44px] tracking-[0.3em] bg-[#121814] border-2 border-[#ffffff33] focus:border-[#5fd18a] outline-none rounded-[10px] py-3"
      />
      <ErrorText text={error} />
      <button type="submit" className={mainBtn + " max-w-[340px]"} disabled={busy || pin.length !== 6}>
        {busy ? "Checking…" : "Start"}
      </button>
    </form>
  );
}

// 2. Confirm identity + photo
function ConfirmStep({ test, onDone }: { test: Test; onDone: () => Promise<void> }) {
  const video = useRef<HTMLVideoElement>(null);
  const stream = useRef<MediaStream | null>(null);
  const [camError, setCamError] = useState("");
  const { busy, error, run } = useStep();

  useEffect(() => {
    let stop = false;
    navigator.mediaDevices
      ?.getUserMedia({ video: { width: 640, height: 480 }, audio: false })
      .then((s) => {
        if (stop) return s.getTracks().forEach((t) => t.stop());
        stream.current = s;
        if (video.current) video.current.srcObject = s;
      })
      .catch(() => setCamError("Camera not working. Ask the proctor."));
    return () => {
      stop = true;
      stream.current?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  const confirm = () =>
    run(async () => {
      const v = video.current;
      if (!v || !v.videoWidth) throw new Error("Camera not ready. Wait a moment.");
      const c = document.createElement("canvas");
      c.width = v.videoWidth;
      c.height = v.videoHeight;
      c.getContext("2d")!.drawImage(v, 0, 0);
      const blob = await new Promise<Blob | null>((r) => c.toBlob(r, "image/jpeg", 0.85));
      if (!blob) throw new Error("Photo failed. Try again.");
      await upload("/api/station/photo", { photo: new File([blob], "photo.jpg", { type: "image/jpeg" }) });
      await onDone();
    });

  return (
    <div className="space-y-5 text-center">
      <h1 className="font-heading font-bold text-[34px]">Is this you?</h1>
      <div className="bg-[#121814] rounded-[10px] p-5">
        <div className="font-heading font-bold text-[30px]">{test.officer.name}</div>
        <div className="text-[20px] text-[#c5c9c6]">
          {test.officer.rank} · <span className="font-mono">{test.officer.serviceNumber}</span>
        </div>
      </div>
      <div className="mx-auto w-full max-w-[360px] aspect-[4/3] bg-black rounded-[10px] overflow-hidden flex items-center justify-center">
        {camError ? <span className="text-[18px] text-[#ff8a80] px-4">{camError}</span> : <video ref={video} autoPlay playsInline muted className="w-full h-full object-cover" />}
      </div>
      <p className="text-[18px] text-[#c5c9c6]">Look at the camera. We take one photo.</p>
      <ErrorText text={error} />
      <button className={mainBtn} disabled={busy || !!camError} onClick={confirm}>
        {busy ? "Saving photo…" : "Yes, this is me"}
      </button>
      <button
        className={plainBtn}
        disabled={busy}
        onClick={() =>
          run(async () => {
            await stationApi("/api/station/not-me", { method: "POST" });
            unlockToken = null;
            await onDone();
          })
        }
      >
        This isn&apos;t me
      </button>
    </div>
  );
}

// 3. Agree
function AgreeStep({ onDone }: { onDone: () => Promise<void> }) {
  const { busy, error, run } = useStep();
  return (
    <div className="space-y-5">
      <h1 className="font-heading font-bold text-[34px] text-center">Before you start</h1>
      <ul className="text-[21px] space-y-3 bg-[#121814] rounded-[10px] p-6 list-disc pl-10">
        <li>Answer honestly. There are no trick questions.</li>
        <li>A psychiatrist reads your answers.</li>
        <li>You will also record short voice answers.</li>
        <li>Raise your hand if you need help.</li>
      </ul>
      <ErrorText text={error} />
      <button
        className={mainBtn}
        disabled={busy}
        onClick={() => run(async () => { await stationApi("/api/station/start", { method: "POST" }); await onDone(); })}
      >
        {busy ? "Starting…" : "I agree. Start test."}
      </button>
    </div>
  );
}

// 4. Questions
function QuestionStep({ test, onDone }: { test: Test; onDone: () => Promise<void> }) {
  const total = test.questions.length;
  const [answers, setAnswers] = useState(test.answers);
  const firstOpen = test.questions.findIndex((q) => !answers[q.id]);
  const [index, setIndex] = useState(firstOpen < 0 ? total - 1 : firstOpen);
  const { busy, error, run } = useStep();
  const q = test.questions[index];
  const done = Object.keys(answers).length;

  const choose = (answer: string) =>
    run(async () => {
      await stationApi("/api/station/answer", { method: "POST", json: { questionId: q.id, answer } });
      const next: Record<string, string> = { ...answers, [q.id]: answer };
      setAnswers(next);
      const nextOpen = test.questions.findIndex((x, i) => i > index && !next[x.id]);
      const anyOpen = test.questions.findIndex((x) => !next[x.id]);
      if (nextOpen >= 0) setIndex(nextOpen);
      else if (anyOpen >= 0) setIndex(anyOpen);
      else await onDone();
    });

  return (
    <div className="space-y-6">
      <div>
        <div className="flex justify-between text-[18px] text-[#c5c9c6] mb-2">
          <span data-testid="question-count">Question {index + 1} of {total}</span>
          <span>{done} answered</span>
        </div>
        <div className="h-3 bg-[#ffffff1a] rounded-full overflow-hidden">
          <div className="h-full bg-[#5fd18a] transition-all" style={{ width: `${(done / total) * 100}%` }} />
        </div>
      </div>
      <h1 className="font-heading font-semibold text-[28px] sm:text-[32px] leading-snug min-h-[120px]">{q.text}</h1>
      <div className="grid gap-3">
        {["Yes", "Sometimes", "No"].map((a) => (
          <button key={a} disabled={busy} onClick={() => choose(a)} className={answers[q.id] === a ? mainBtn : plainBtn}>
            {a}
          </button>
        ))}
      </div>
      <ErrorText text={error} />
      {index > 0 && (
        <button disabled={busy} onClick={() => setIndex(index - 1)} className="text-[18px] underline text-[#c5c9c6] cursor-pointer">
          ← Back
        </button>
      )}
    </div>
  );
}

// 5. Voice prompts, then submit
function VoiceStep({ test, onDone, onFinished }: { test: Test; onDone: () => Promise<void>; onFinished: () => void }) {
  const open = test.voicePrompts.filter((p) => !test.recorded.includes(p.id));
  const prompt = open[0];
  const number = test.voicePrompts.length - open.length + 1;
  const [recording, setRecording] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [clip, setClip] = useState<{ blob: Blob; url: string; seconds: number } | null>(null);
  const secondsRef = useRef(0);
  const rec = useRef<MediaRecorder | null>(null);
  const { busy, error, setError, run } = useStep();

  useEffect(() => {
    if (!recording) return;
    const t = setInterval(() => setSeconds((s) => (secondsRef.current = s + 1)), 1000);
    return () => clearInterval(t);
  }, [recording]);

  useEffect(() => () => rec.current?.stream.getTracks().forEach((t) => t.stop()), []);

  const start = async () => {
    setError("");
    if (typeof MediaRecorder === "undefined" || !MediaRecorder.isTypeSupported("audio/webm")) {
      return setError("Recording needs Chrome or Edge. Ask the proctor.");
    }
    try {
      const s = await navigator.mediaDevices.getUserMedia({ audio: true });
      const chunks: Blob[] = [];
      const r = new MediaRecorder(s, { mimeType: "audio/webm" });
      r.ondataavailable = (e) => e.data.size && chunks.push(e.data);
      r.onstop = () => {
        s.getTracks().forEach((t) => t.stop());
        const blob = new Blob(chunks, { type: "audio/webm" });
        setClip({ blob, url: URL.createObjectURL(blob), seconds: secondsRef.current });
      };
      r.start();
      rec.current = r;
      setSeconds(0);
      secondsRef.current = 0;
      setClip(null);
      setRecording(true);
    } catch {
      setError("Microphone not working. Ask the proctor.");
    }
  };
  const stop = () => {
    rec.current?.stop();
    setRecording(false);
  };

  if (!prompt) {
    return (
      <div className="space-y-5 text-center">
        <h1 className="font-heading font-bold text-[34px]">All done</h1>
        <p className="text-[22px] text-[#c5c9c6]">Send your answers to finish.</p>
        <ErrorText text={error} />
        <button
          className={mainBtn}
          disabled={busy}
          onClick={() => run(async () => { await stationApi("/api/station/submit", { method: "POST" }); onFinished(); })}
        >
          {busy ? "Sending…" : "Send my answers"}
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-5 text-center">
      <div className="text-[18px] text-[#c5c9c6]" data-testid="voice-count">
        Voice {number} of {test.voicePrompts.length}
      </div>
      <h1 className="font-heading font-semibold text-[28px] sm:text-[32px] leading-snug">{prompt.text}</h1>
      {recording ? (
        <button className={`${bigBtn} bg-[#b83a2f] hover:bg-[#962e25] text-white`} onClick={stop}>
          ■ Stop ({seconds}s)
        </button>
      ) : clip ? (
        <>
          <VoicePlayer src={clip.url} durationSec={clip.seconds} dark />
          <button
            className={mainBtn}
            disabled={busy}
            onClick={() =>
              run(async () => {
                if (clip.blob.size < 1000) throw new Error("Too short. Record again.");
                await upload("/api/station/voice", { promptId: String(prompt.id), durationSec: String(clip.seconds), audio: new File([clip.blob], "voice.webm", { type: "audio/webm" }) });
                setClip(null);
                await onDone();
              })
            }
          >
            {busy ? "Saving…" : "Next"}
          </button>
          <button className={plainBtn} disabled={busy} onClick={start}>
            Record again
          </button>
        </>
      ) : (
        <button className={mainBtn} onClick={start}>
          ● Record
        </button>
      )}
      <ErrorText text={error} />
    </div>
  );
}
