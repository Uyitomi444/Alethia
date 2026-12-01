"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import React, { useCallback, useEffect, useRef, useState } from "react";

// ---------- fetch helper ----------

export const SERVER_ERROR = "Something went wrong, try again.";

/** fetch + JSON. Throws an Error with a friendly message on failure. */
export async function api<T = Record<string, unknown>>(url: string, init?: RequestInit & { json?: unknown }): Promise<T> {
  let res: Response;
  try {
    res = await fetch(url, {
      cache: "no-store",
      ...init,
      headers: { ...(init?.headers as Record<string, string> | undefined), ...(init?.json !== undefined ? { "Content-Type": "application/json" } : {}) },
      body: init?.json !== undefined ? JSON.stringify(init.json) : init?.body,
    });
  } catch {
    throw new Error("No connection. Try again.");
  }
  const data = await res.json().catch(() => ({}));
  if (res.status === 401 && typeof window !== "undefined" && !url.startsWith("/api/auth/") && !url.startsWith("/api/station")) {
    window.location.href = `/auth?redirect=${encodeURIComponent(window.location.pathname)}`;
  }
  if (!res.ok) throw new Error(typeof data.error === "string" ? data.error : SERVER_ERROR);
  return data as T;
}

/** Load data from a URL, with reload(). */
export function useData<T>(url: string, pollMs?: number) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState("");
  const reload = useCallback(async () => {
    try {
      setData(await api<T>(url));
      setError("");
    } catch (e) {
      setError((e as Error).message);
    }
  }, [url]);
  useEffect(() => {
    const first = setTimeout(reload, 0);
    const t = pollMs ? setInterval(reload, pollMs) : undefined;
    return () => {
      clearTimeout(first);
      if (t) clearInterval(t);
    };
  }, [reload, pollMs]);
  return { data, error, reload };
}

// ---------- button with loading → success / error ----------

type BtnProps = {
  onClick: () => Promise<string | void> | string | void;
  children: React.ReactNode;
  busyText?: string;
  doneText?: string;
  variant?: "main" | "plain" | "danger";
  big?: boolean;
  disabled?: boolean;
  type?: "button" | "submit";
  className?: string;
};

/** Runs onClick, shows "Working…", then "Done" or the error message. onClick may return a success text. */
export function ActionButton({ onClick, children, busyText = "Working…", doneText, variant = "main", big, disabled, type = "button", className = "" }: BtnProps) {
  const [state, setState] = useState<"idle" | "busy" | "done">("idle");
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");
  const run = async () => {
    if (state === "busy") return;
    setState("busy");
    setErr("");
    try {
      const out = await onClick();
      setMsg(typeof out === "string" ? out : doneText ?? "Done ✓");
      setState("done");
      setTimeout(() => setState((s) => (s === "done" ? "idle" : s)), 2500);
    } catch (e) {
      setErr((e as Error).message || SERVER_ERROR);
      setState("idle");
    }
  };
  const look =
    variant === "main"
      ? "bg-[#1B7339] hover:bg-[#12562b] text-white"
      : variant === "danger"
        ? "bg-white border-2 border-[#b83a2f] text-[#b83a2f] hover:bg-[#b83a2f0d]"
        : "bg-white border-2 border-[#c9cdca] text-[#121814] hover:border-[#1B7339]";
  return (
    <div className={className}>
      <button
        type={type}
        onClick={type === "button" ? run : undefined}
        disabled={disabled || state === "busy"}
        className={`${look} ${big ? "w-full py-4 text-[18px]" : "px-4 py-2.5 text-[15px]"} font-semibold rounded-[6px] transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed`}
      >
        {state === "busy" ? busyText : state === "done" ? msg : children}
      </button>
      {err && (
        <p role="alert" className="mt-2 text-[14px] text-[#b83a2f] font-medium">
          {err}
        </p>
      )}
    </div>
  );
}

// ---------- layout ----------

export function PortalShell<T extends string>({
  title, tabs, tab, onTab, children,
}: { title: string; tabs: readonly { id: T; label: string; count?: number }[]; tab: T; onTab: (t: T) => void; children: React.ReactNode }) {
  const router = useRouter();
  const [me, setMe] = useState<{ name: string; place: string | null } | null>(null);
  useEffect(() => {
    api<{ user: { name: string; place: string | null } }>("/api/auth/me").then((d) => setMe(d.user)).catch(() => {});
  }, []);
  const signOut = async () => {
    await api("/api/auth/logout", { method: "POST" }).catch(() => {});
    router.replace("/auth");
  };
  return (
    <div className="min-h-screen bg-[#F4F6F5] text-[#121814]">
      <header className="bg-[#0d1210] text-white">
        <div className="max-w-[1000px] mx-auto px-4 py-3 flex items-center gap-3">
          <Image src="/ALETHIA.png" alt="Alethia" width={28} height={28} className="rounded-[3px]" />
          <div className="min-w-0 flex-1">
            <div className="font-heading font-bold text-[16px] leading-tight">{title}</div>
            {me && <div className="text-[12px] text-[#9aa29d] truncate">{me.name}{me.place ? ` · ${me.place}` : ""}</div>}
          </div>
          <Link href="/" className="text-[14px] font-semibold border border-[#ffffff33] rounded-[6px] px-3 py-1.5 hover:bg-[#ffffff14]">
            Home
          </Link>
          <button onClick={signOut} className="text-[14px] font-semibold border border-[#ffffff33] rounded-[6px] px-3 py-1.5 hover:bg-[#ffffff14] cursor-pointer">
            Sign out
          </button>
        </div>
        <nav className="max-w-[1000px] mx-auto px-2 flex overflow-x-auto" role="tablist">
          {tabs.map((t) => (
            <button
              key={t.id}
              role="tab"
              aria-selected={tab === t.id}
              onClick={() => onTab(t.id)}
              className={`px-4 py-3 text-[15px] font-semibold border-b-[3px] whitespace-nowrap cursor-pointer ${
                tab === t.id ? "border-[#5fd18a] text-white" : "border-transparent text-[#9aa29d] hover:text-white"
              }`}
            >
              {t.label}
              {t.count ? <span className="ml-2 bg-[#1B7339] text-white text-[12px] rounded-full px-2 py-0.5">{t.count}</span> : null}
            </button>
          ))}
        </nav>
      </header>
      <main className="max-w-[1000px] mx-auto px-4 py-6 space-y-5">
        {children}
      </main>
    </div>
  );
}

export function Card({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <section className={`bg-white border border-[#e2e5e3] rounded-[8px] p-5 ${className}`}>{children}</section>;
}

export function Empty({ children }: { children: React.ReactNode }) {
  return <div className="text-center text-[16px] text-[#6a716c] py-10 border-2 border-dashed border-[#d5d9d6] rounded-[8px] bg-white">{children}</div>;
}

export function LoadState({ error, retry }: { error: string; retry: () => void }) {
  if (!error) return <div className="text-[15px] text-[#6a716c] py-6">Loading…</div>;
  return (
    <div role="alert" className="p-4 bg-[#b83a2f10] border border-[#b83a2f55] rounded-[8px] text-[15px] text-[#b83a2f]">
      {error}{" "}
      <button onClick={retry} className="underline font-semibold cursor-pointer">Try again</button>
    </div>
  );
}

export function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="block text-[14px] font-semibold mb-1.5">{label}</span>
      {children}
    </label>
  );
}

export const inputCls =
  "w-full text-[16px] px-3 py-2.5 bg-white border-2 border-[#c9cdca] rounded-[6px] focus:outline-none focus:border-[#1B7339]";

export function Pill({ tone, children }: { tone: "green" | "red" | "amber" | "grey" | "blue"; children: React.ReactNode }) {
  const c = {
    green: "bg-[#1B733918] text-[#1B7339]",
    red: "bg-[#b83a2f18] text-[#b83a2f]",
    amber: "bg-[#b8791f1f] text-[#8a5e12]",
    grey: "bg-[#12181410] text-[#4a514c]",
    blue: "bg-[#2563eb18] text-[#1d4ed8]",
  }[tone];
  return <span className={`inline-block text-[13px] font-semibold rounded-full px-2.5 py-0.5 ${c}`}>{children}</span>;
}

export const resultTone = (r: string) => (r === "Fit" ? "green" : r === "Unfit" ? "red" : r === "Needs review" ? "amber" : "grey") as "green" | "red" | "amber" | "grey";

// ---------- voice player ----------

const mmss = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

/**
 * Play button + length label. WebM files from MediaRecorder have no duration in their header,
 * so we use the saved length, or make the browser scan to the end once to find it.
 */
export function VoicePlayer({ src, durationSec, dark }: { src: string; durationSec?: number | null; dark?: boolean }) {
  const audio = useRef<HTMLAudioElement>(null);
  const [length, setLength] = useState<number | null>(durationSec || null);
  const [playing, setPlaying] = useState(false);
  const [pos, setPos] = useState(0);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const a = audio.current;
    if (!a) return;
    const found = () => {
      if (Number.isFinite(a.duration) && a.duration > 0) {
        setLength((l) => l ?? a.duration);
        if (a.currentTime > 1e6) a.currentTime = 0;
      }
    };
    const meta = () => {
      if (!Number.isFinite(a.duration)) a.currentTime = 1e101; // forces Chrome to work out the real length
      else found();
    };
    const time = () => setPos(a.currentTime > 1e6 ? 0 : a.currentTime);
    const end = () => { setPlaying(false); setPos(0); };
    a.addEventListener("loadedmetadata", meta);
    a.addEventListener("durationchange", found);
    a.addEventListener("timeupdate", time);
    a.addEventListener("ended", end);
    a.addEventListener("error", () => setFailed(true));
    return () => {
      a.removeEventListener("loadedmetadata", meta);
      a.removeEventListener("durationchange", found);
      a.removeEventListener("timeupdate", time);
      a.removeEventListener("ended", end);
    };
  }, [src]);

  const toggle = async () => {
    const a = audio.current!;
    if (playing) { a.pause(); setPlaying(false); return; }
    try { await a.play(); setPlaying(true); } catch { setFailed(true); }
  };
  const pct = length ? Math.min(100, (pos / length) * 100) : 0;
  return (
    <div className={`flex items-center gap-3 rounded-[8px] px-3 py-2 ${dark ? "bg-[#121814]" : "bg-[#F4F6F5]"}`}>
      <audio ref={audio} src={src} preload="metadata" />
      <button
        type="button"
        onClick={toggle}
        aria-label={playing ? "Pause" : "Play"}
        className="w-11 h-11 shrink-0 rounded-full bg-[#1B7339] hover:bg-[#12562b] text-white text-[16px] flex items-center justify-center cursor-pointer"
      >
        {playing ? "❚❚" : "▶"}
      </button>
      <div className={`flex-1 h-2 rounded-full overflow-hidden ${dark ? "bg-[#ffffff26]" : "bg-[#dfe3e0]"}`}>
        <div className="h-full bg-[#1B7339]" style={{ width: `${pct}%` }} />
      </div>
      <span data-testid="voice-length" className={`text-[14px] font-mono shrink-0 ${dark ? "text-[#c5c9c6]" : "text-[#4a514c]"}`}>
        {failed ? "Can't play" : `${mmss(pos)} / ${length ? mmss(length) : "–:––"}`}
      </span>
    </div>
  );
}
