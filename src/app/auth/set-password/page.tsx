"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import React, { useState } from "react";

const MIN_LENGTH = 12;

export default function SetPasswordPage() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (password.length < MIN_LENGTH) {
      setError(`Use at least ${MIN_LENGTH} characters.`);
      return;
    }
    if (password !== confirm) {
      setError("The two passwords do not match.");
      return;
    }
    setSaving(true);
    try {
      const res = await fetch("/api/auth/update-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) throw new Error(data.error || "Could not set your password.");
      router.replace("/auth?notice=password_set");
    } catch (err) {
      setError((err as Error).message);
      setSaving(false);
    }
  };

  const inputClass =
    "w-full bg-[#18201a] border border-[#ffffff20] rounded-[2px] px-3.5 py-2.5 text-[14px] text-white placeholder-[#5c635e] focus:outline-none focus:border-[#1B7339]";

  return (
    <div className="min-h-screen bg-[#0d1210] flex items-center justify-center p-4">
      <form onSubmit={handleSubmit} className="w-full max-w-sm bg-[#121814] border border-[#ffffff14] rounded-[3px] p-7 space-y-4">
        <div className="flex items-center gap-2.5">
          <Image src="/ALETHIA.png" alt="Alethia" width={28} height={28} className="h-7 w-auto rounded-[2px]" />
          <span className="font-heading font-bold text-[16px] tracking-[0.12em] text-white">ALETHIA</span>
        </div>
        <div>
          <h1 className="font-heading font-bold text-xl text-white">Set your password</h1>
          <p className="text-[13px] text-[#8a908c] mt-1">At least {MIN_LENGTH} characters. A short sentence works well.</p>
        </div>
        {error && (
          <div role="alert" className="p-3 bg-[#b83a2f1a] border border-[#b83a2f66] text-[#f87171] text-[13px] rounded-[2px]">
            {error}
          </div>
        )}
        <div>
          <label htmlFor="new-password" className="block text-[12px] text-[#8a908c] font-semibold mb-1.5">
            New password
          </label>
          <input
            id="new-password"
            type="password"
            autoComplete="new-password"
            minLength={MIN_LENGTH}
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className={inputClass}
          />
        </div>
        <div>
          <label htmlFor="confirm-password" className="block text-[12px] text-[#8a908c] font-semibold mb-1.5">
            Confirm password
          </label>
          <input
            id="confirm-password"
            type="password"
            autoComplete="new-password"
            required
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            className={inputClass}
          />
        </div>
        <button
          type="submit"
          disabled={saving}
          className="w-full py-2.5 bg-[#1B7339] hover:bg-[#12562b] text-white font-semibold text-[14px] rounded-[2px] cursor-pointer disabled:opacity-50"
        >
          {saving ? "Saving…" : "Set password"}
        </button>
      </form>
    </div>
  );
}
