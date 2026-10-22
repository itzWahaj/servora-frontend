"use client";

import React, { useEffect, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { motion } from "motion/react";
import { Lock, Mail, ArrowRight, Globe } from "lucide-react";
import { useRestaurant } from "@/lib/store";
import { LANDING_FOOD } from "@/lib/landing-images";

const FACEBOOK_URL = "https://www.facebook.com/thefoodieslounge/";

export default function LoginPage() {
  const router = useRouter();
  const { login, user, authReady } = useRestaurant();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (authReady && user) {
      router.replace("/dashboard");
    }
  }, [authReady, user, router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsLoading(true);
    try {
      await login(email, password);
      router.replace("/dashboard");
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : "Could not sign in. Check your credentials and that the API is running.";
      setError(message);
    } finally {
      setIsLoading(false);
    }
  };

  if (!authReady || user) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-[#1A100C] text-[#E9DED5]">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-[#3A2018] border-t-[#D9A51C]" />
        <p className="text-sm font-semibold">
          {user ? "Opening console…" : "Loading…"}
        </p>
      </div>
    );
  }

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden px-4 py-10">
      {/* Full-bleed lounge atmosphere */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={LANDING_FOOD.hero}
        alt=""
        className="absolute inset-0 h-full w-full object-cover"
      />
      <div className="absolute inset-0 bg-[#1A100C]/72" />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_70%_55%_at_50%_40%,rgba(26,16,12,0.35),rgba(26,16,12,0.85))]" />
      <div
        aria-hidden
        className="pointer-events-none absolute -top-24 left-1/2 h-64 w-[36rem] -translate-x-1/2 rounded-full bg-[#D9A51C]/15 blur-3xl"
      />

      <motion.div
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
        className="relative w-full max-w-[26rem]"
      >
        <div className="overflow-hidden rounded-[1.75rem] border border-white/15 bg-[#FFFCF7]/95 shadow-[0_28px_80px_rgba(0,0,0,0.45)] backdrop-blur-md">
          <div className="border-b border-[#E9DED5] bg-white/80 px-8 pt-8 pb-6 text-center">
            <div className="relative mx-auto mb-4 h-24 w-24 overflow-hidden rounded-full border-2 border-[#D9A51C] bg-white p-1.5 shadow-[0_8px_24px_rgba(26,16,12,0.12)]">
              <Image
                src="/logo.jpg"
                alt="The Foodie's Lounge"
                width={96}
                height={96}
                className="h-full w-full object-contain"
                priority
              />
            </div>
            <p className="font-[family-name:var(--font-display)] text-xl font-bold tracking-tight text-[#2B1A15]">
              The Foodie&apos;s Lounge
            </p>
            <p className="mt-1 text-xs text-[#806D63]">
              Staff console — kitchen &amp; operations
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4 px-8 py-7">
            <div>
              <label className="mb-1.5 block text-[11px] font-semibold tracking-[0.08em] text-[#806D63] uppercase">
                Staff email
              </label>
              <div className="relative">
                <Mail className="absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#806D63]" />
                <input
                  type="email"
                  required
                  autoComplete="username"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@foodieslounge.com"
                  className="w-full rounded-xl border border-[#E9DED5] bg-white py-3 pr-4 pl-10 text-sm font-medium text-[#2B1A15] placeholder:text-[#806D63]/70 transition focus:border-[#D9A51C] focus:ring-2 focus:ring-[#D9A51C]/20 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-[11px] font-semibold tracking-[0.08em] text-[#806D63] uppercase">
                Password
              </label>
              <div className="relative">
                <Lock className="absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#806D63]" />
                <input
                  type="password"
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full rounded-xl border border-[#E9DED5] bg-white py-3 pr-4 pl-10 text-sm font-medium text-[#2B1A15] placeholder:text-[#806D63]/70 transition focus:border-[#D9A51C] focus:ring-2 focus:ring-[#D9A51C]/20 focus:outline-none"
                />
              </div>
            </div>

            {error ? (
              <p className="rounded-xl border border-[#D9362B]/25 bg-[#D9362B]/10 px-3 py-2.5 text-xs font-medium text-[#D9362B]">
                {error}
              </p>
            ) : null}

            <button
              type="submit"
              disabled={isLoading}
              className="dashboard-btn flex w-full items-center justify-center gap-2 rounded-xl bg-[#3A2018] py-3.5 text-sm font-bold text-white shadow-[0_10px_24px_rgba(58,32,24,0.28)] transition hover:bg-[#4A2A20] hover:shadow-[0_12px_28px_rgba(58,32,24,0.35)] disabled:opacity-60"
            >
              <span>{isLoading ? "Signing in…" : "Sign in"}</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>

          <div className="border-t border-[#E9DED5] px-8 py-4 text-center">
            <a
              href={FACEBOOK_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 text-xs font-semibold text-[#3A2018] transition-colors hover:text-[#D9A51C]"
            >
              <Globe className="h-3.5 w-3.5" />
              Visit us on Facebook
            </a>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
