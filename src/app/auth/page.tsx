"use client";

import Link from "next/link";
import Image from "next/image";
import { useRouter, useSearchParams } from "next/navigation";
import React, { Suspense, useState } from "react";

const NOTICES: Record<string, { tone: "ok" | "error"; text: string }> = {
  password_set: { tone: "ok", text: "Your password has been set. Please sign in." },
  link_invalid: { tone: "error", text: "That link is invalid or has expired. Request a new password reset below." },
};

export default function AuthPage() {
  return (
    <Suspense fallback={null}>
      <AuthContent />
    </Suspense>
  );
}

function AuthContent() {
  const router = useRouter();
  const notice = NOTICES[useSearchParams().get("notice") ?? ""];

  // Clean form state without prefilled credentials
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  // Forgot Password Modal State
  const [showForgotModal, setShowForgotModal] = useState(false);
  const [forgotEmail, setForgotEmail] = useState("");
  const [forgotLoading, setForgotLoading] = useState(false);
  const [forgotMessage, setForgotMessage] = useState("");
  const [forgotError, setForgotError] = useState("");

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (!email.trim() || !password) {
      setError("Please fill in both email and password.");
      return;
    }

    setIsLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: email.trim(),
          password,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        setError(data.error || "Authentication failed. Please verify credentials.");
        setIsLoading(false);
        return;
      }

      // Role is determined from user profile on the server
      const target = data.destination || "/";
      router.push(target);
    } catch {
      setError("Unable to connect to authentication service. Please try again.");
      setIsLoading(false);
    }
  };

  const handleSendResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setForgotError("");
    setForgotMessage("");

    if (!forgotEmail.trim() || !forgotEmail.includes("@")) {
      setForgotError("Please enter a valid official email address.");
      return;
    }

    setForgotLoading(true);
    try {
      const res = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: forgotEmail.trim() }),
      });

      const data = await res.json();
      if (res.ok && data.success) {
        setForgotMessage(data.message || "Password reset instructions have been dispatched to your email.");
      } else {
        setForgotError(data.error || "Unable to process password reset. Please try again.");
      }
    } catch {
      setForgotError("Network error. Please try again later.");
    } finally {
      setForgotLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0d1210] text-[#F8F9FA] relative flex items-center justify-center p-4 sm:p-6 font-sans overflow-hidden">
      {/* Background 52px Grid */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          backgroundImage:
            "linear-gradient(#ffffff08 1px, transparent 1px), linear-gradient(90deg, #ffffff08 1px, transparent 1px)",
          backgroundSize: "52px 52px",
        }}
      />

      <div className="relative z-10 w-full max-w-[420px] my-8">
        {/* Brand Header */}
        <Link href="/" className="flex items-center gap-3 justify-center mb-8 group">
          <div className="h-10 w-10 relative shrink-0 flex items-center">
            <Image
              src="/ALETHIA.png"
              alt="Alethia Logo"
              width={40}
              height={40}
              className="h-10 w-auto object-contain rounded-[2px]"
              priority
            />
          </div>
          <div className="leading-tight text-left">
            <div className="font-heading font-bold text-[20px] tracking-[0.14em] text-white">
              ALETHIA
            </div>
            <div className="text-[10px] tracking-[0.06em] text-[#8a908c]">
              Psychiatric Fitness Certification
            </div>
          </div>
        </Link>

        {/* Login Card */}
        <div className="bg-[#121814] border border-[#ffffff14] rounded-[3px] p-6 sm:p-8 shadow-2xl">
          <div className="mb-6">
            <h1 className="font-heading font-bold text-xl sm:text-2xl text-white">
              Sign In
            </h1>
            <p className="text-[13px] text-[#8a908c] mt-1.5">
              Enter your command credentials to access your designated workspace.
            </p>
          </div>

          {notice && !error && (
            <div
              role="status"
              className={`mb-4 p-3 rounded-[2px] text-[13px] border ${
                notice.tone === "ok"
                  ? "bg-[#1B73391a] border-[#1B733966] text-[#5fd18a]"
                  : "bg-[#b83a2f1a] border-[#b83a2f66] text-[#f87171]"
              }`}
            >
              {notice.text}
            </div>
          )}
          {error && (
            <div className="mb-5 p-3 rounded-[2px] bg-[#b83a2f1a] border border-[#b83a2f44] text-[13px] text-[#f28b82] leading-snug">
              {error}
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-4">
            {/* Email Field (No prefilled default) */}
            <div>
              <label
                htmlFor="email-input"
                className="block text-[12px] font-semibold tracking-[0.06em] text-[#a7ada9] uppercase mb-1.5"
              >
                Official Email
              </label>
              <input
                id="email-input"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@agency.gov.ng"
                className="w-full bg-[#18201a] border border-[#ffffff20] rounded-[2px] px-3.5 py-2.5 text-[14px] text-white placeholder-[#5c635e] focus:outline-none focus:border-[#1B7339] transition-colors"
              />
            </div>

            {/* Password Field (No prefilled default) */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label
                  htmlFor="password-input"
                  className="block text-[12px] font-semibold tracking-[0.06em] text-[#a7ada9] uppercase"
                >
                  Password
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setForgotEmail(email);
                    setForgotMessage("");
                    setForgotError("");
                    setShowForgotModal(true);
                  }}
                  className="text-[12px] text-[#5fd18a] hover:underline bg-transparent border-none p-0 cursor-pointer"
                >
                  Forgot password?
                </button>
              </div>
              <div className="relative">
                <input
                  id="password-input"
                  type={showPassword ? "text" : "password"}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                  className="w-full bg-[#18201a] border border-[#ffffff20] rounded-[2px] px-3.5 py-2.5 text-[14px] text-white placeholder-[#5c635e] focus:outline-none focus:border-[#1B7339] transition-colors pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#8a908c] hover:text-white p-1 text-[11px] cursor-pointer"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? "Hide" : "Show"}
                </button>
              </div>
            </div>

            {/* Submit Button */}
            <div className="pt-2">
              <button
                type="submit"
                disabled={isLoading}
                className="w-full font-semibold text-[14.5px] text-white bg-[#1B7339] hover:bg-[#12562b] disabled:opacity-60 py-3 rounded-[2px] transition-colors cursor-pointer text-center"
              >
                {isLoading ? "Authenticating..." : "Sign in"}
              </button>
            </div>
          </form>

          {/* Back to Home Link */}
          <div className="mt-6 pt-5 border-t border-[#ffffff10] text-center">
            <Link
              href="/"
              className="text-[12.5px] text-[#8a908c] hover:text-[#5fd18a] transition-colors"
            >
              &larr; Return to Homepage
            </Link>
          </div>
        </div>
      </div>

      {/* Forgot Password Modal (Working Supabase reset email) */}
      {showForgotModal && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowForgotModal(false);
          }}
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div className="bg-[#121814] border border-[#ffffff20] rounded-[3px] p-6 max-w-sm w-full text-left relative">
            <button
              onClick={() => setShowForgotModal(false)}
              className="absolute top-4 right-4 text-[#8a908c] hover:text-white text-lg font-bold"
            >
              ✕
            </button>
            <h3 className="font-heading font-semibold text-lg text-white mb-2">
              Reset Password
            </h3>
            <p className="text-[13px] leading-relaxed text-[#a7ada9] mb-4">
              Enter your official email address to receive a secure password reset link.
            </p>

            {forgotError && (
              <div className="mb-4 p-2.5 bg-[#b83a2f1a] border border-[#b83a2f44] text-[#f28b82] text-[12px] rounded-[2px]">
                {forgotError}
              </div>
            )}

            {forgotMessage && (
              <div className="mb-4 p-2.5 bg-[#1B73391a] border border-[#1B733944] text-[#5fd18a] text-[12px] rounded-[2px]">
                {forgotMessage}
              </div>
            )}

            <form onSubmit={handleSendResetPassword} className="space-y-3.5">
              <div>
                <label className="block text-[11px] font-semibold text-[#8a908c] uppercase mb-1">
                  Official Email
                </label>
                <input
                  type="email"
                  required
                  value={forgotEmail}
                  onChange={(e) => setForgotEmail(e.target.value)}
                  placeholder="name@agency.gov.ng"
                  className="w-full bg-[#18201a] border border-[#ffffff20] rounded-[2px] px-3 py-2 text-[13.5px] text-white focus:outline-none focus:border-[#1B7339]"
                />
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowForgotModal(false)}
                  className="flex-1 py-2 text-[13px] font-semibold text-[#8a908c] hover:text-white border border-[#ffffff20] rounded-[2px] transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={forgotLoading}
                  className="flex-1 py-2 text-[13px] font-semibold text-white bg-[#1B7339] hover:bg-[#12562b] disabled:opacity-60 rounded-[2px] transition-colors"
                >
                  {forgotLoading ? "Sending..." : "Send Link"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
