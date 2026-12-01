"use client";

import Link from "next/link";
import Image from "next/image";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { api, inputCls } from "@/components/ui";

export default function AuthPage() {
  return (
    <Suspense fallback={null}>
      <SignIn />
    </Suspense>
  );
}

function SignIn() {
  const router = useRouter();
  const wanted = useSearchParams().get("redirect") ?? "";
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e: { preventDefault(): void }) => {
    e.preventDefault();
    setError("");
    if (!email.trim() || !password) return setError("Enter your email and password.");
    setBusy(true);
    try {
      const r = await api<{ redirect: string }>("/api/auth/login", { method: "POST", json: { email: email.trim(), password } });
      // Only follow ?redirect= if it is inside this user's own portal.
      router.replace(wanted.startsWith(r.redirect) ? wanted : r.redirect);
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  };

  return (
    <div className="relative min-h-screen bg-[#F4F6F5] flex flex-col items-center justify-center px-4 pt-20 pb-10">
      <Link href="/" className="absolute top-4 left-4 text-[15px] font-semibold text-[#1B7339] bg-white border border-[#c9cdca] rounded-[6px] px-3 py-2 hover:border-[#1B7339]">
        ← Back to homepage
      </Link>
      <Link href="/" className="flex items-center gap-2.5 mb-6">
        <Image src="/ALETHIA.png" alt="" width={36} height={36} className="rounded-[4px]" />
        <span className="font-heading font-bold text-[20px] tracking-[0.14em]">ALETHIA</span>
      </Link>
      <form onSubmit={submit} className="w-full max-w-[400px] bg-white border border-[#e2e5e3] rounded-[10px] p-6 space-y-4 shadow-sm">
        <h1 className="font-heading font-bold text-[24px]">Staff sign in</h1>
        {error && (
          <div role="alert" className="p-3 bg-[#b83a2f10] border border-[#b83a2f55] rounded-[6px] text-[15px] text-[#b83a2f] font-medium">
            {error}
          </div>
        )}
        <label className="block">
          <span className="block text-[14px] font-semibold mb-1.5">Email</span>
          <input id="email" type="email" autoComplete="username" className={inputCls} value={email} onChange={(e) => setEmail(e.target.value)} />
        </label>
        <label className="block">
          <span className="block text-[14px] font-semibold mb-1.5">Password</span>
          <div className="relative">
            <input
              id="password"
              type={show ? "text" : "password"}
              autoComplete="current-password"
              className={inputCls + " pr-16"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            <button type="button" onClick={() => setShow(!show)} className="absolute right-2 top-1/2 -translate-y-1/2 text-[13px] font-semibold text-[#1B7339] px-2 py-1 cursor-pointer">
              {show ? "Hide" : "Show"}
            </button>
          </div>
        </label>
        <button type="submit" disabled={busy} className="w-full py-3.5 bg-[#1B7339] hover:bg-[#12562b] text-white text-[17px] font-semibold rounded-[6px] cursor-pointer disabled:opacity-50">
          {busy ? "Signing in…" : "Sign in"}
        </button>
        <p className="text-[13px] text-[#6a716c] text-center">Forgot your password? Ask your admin.</p>
      </form>
      <div className="mt-5 flex flex-wrap justify-center gap-x-6 gap-y-2 text-[14px]">
        <Link href="/verify" className="text-[#1B7339] font-semibold underline">
          Check a certificate
        </Link>
        {/* Plain link on purpose: the station page needs a full load for its camera/microphone permissions. */}
        <a href="/officer-station" className="text-[#4a514c] underline">
          Officer? Go to the test station
        </a>
      </div>
    </div>
  );
}
