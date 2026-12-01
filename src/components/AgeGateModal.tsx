"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { ShieldAlert, CheckCircle2, XCircle } from "lucide-react";

export function AgeGateModal() {
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    try {
      const verified = localStorage.getItem("cs_age_verified");
      if (!verified) {
        setIsOpen(true);
      }
    } catch {
      setIsOpen(true);
    }
  }, []);

  const handleConfirm = () => {
    try {
      localStorage.setItem("cs_age_verified", "true");
    } catch {
      // ignore storage errors
    }
    setIsOpen(false);
  };

  const handleDecline = () => {
    window.location.href = "https://www.google.com";
  };

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="age-gate-title"
      className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-6 bg-black/85 backdrop-blur-sm overflow-y-auto overscroll-contain"
      style={{
        paddingTop: "max(1rem, env(safe-area-inset-top))",
        paddingBottom: "max(1rem, env(safe-area-inset-bottom))",
      }}
    >
      <div className="w-full max-w-md max-h-[calc(100dvh-2rem)] overflow-y-auto p-5 sm:p-8 rounded-2xl bg-[#11111d]/95 border border-purple-500/35 text-center shadow-2xl shadow-purple-950/60 my-auto">
        <div className="w-14 h-14 sm:w-16 sm:h-16 mx-auto mb-4 rounded-2xl bg-gradient-to-tr from-rose-500 to-red-600 flex items-center justify-center text-white shadow-lg shadow-rose-500/30 shrink-0">
          <ShieldAlert className="w-8 h-8 sm:w-9 sm:h-9" />
        </div>

        <h2 id="age-gate-title" className="text-xl sm:text-2xl font-bold tracking-tight text-white mb-2">
          Adults Only (18+)
        </h2>

        <p className="text-xs sm:text-sm text-slate-300 leading-relaxed mb-5 sm:mb-6">
          TalkToStranger is designed strictly for adults. By clicking enter, you confirm that you are at least{" "}
          <strong className="text-purple-400">18 years of age</strong> and agree to our{" "}
          <Link href="/terms" className="text-cyan-400 underline hover:text-cyan-300">
            Terms of Service
          </Link>
          ,{" "}
          <Link href="/privacy" className="text-cyan-400 underline hover:text-cyan-300">
            Privacy Policy
          </Link>
          , and{" "}
          <Link href="/safety" className="text-cyan-400 underline hover:text-cyan-300">
            Community Rules
          </Link>
          .
        </p>

        <div className="flex flex-col gap-2.5 sm:gap-3">
          <button
            type="button"
            onClick={handleConfirm}
            className="w-full py-3.5 px-4 sm:px-6 rounded-xl font-semibold text-sm sm:text-base text-white bg-gradient-to-r from-purple-600 to-cyan-500 hover:from-purple-500 hover:to-cyan-400 glow-btn transition-all duration-200 flex items-center justify-center gap-2 cursor-pointer"
          >
            <CheckCircle2 className="w-5 h-5 shrink-0" />
            <span>I am 18 or older — Enter</span>
          </button>

          <button
            type="button"
            onClick={handleDecline}
            className="w-full py-2.5 px-4 rounded-xl text-xs sm:text-sm font-medium text-slate-400 hover:text-slate-200 bg-white/5 hover:bg-white/10 transition flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <XCircle className="w-4 h-4 shrink-0" />
            <span>I am under 18 (Exit)</span>
          </button>
        </div>

        <p className="mt-4 sm:mt-5 text-[11px] sm:text-xs text-slate-400 leading-relaxed">
          Zero tolerance for harassment, hate speech, or non-consensual content.
        </p>
      </div>
    </div>
  );
}
