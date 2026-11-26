"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { ArrowRight, Eye, EyeOff, Lock, Mail } from "lucide-react";
import { postLoginPath } from "@/lib/auth";
import { useRestaurant } from "@/lib/store";
import { Magnetic, SERVORA_EASE, SparkCursor } from "@/components/servora/servora-motion";
import { ServoraLogo } from "@/components/servora/ServoraLogo";

const BG =
  "https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=2400&q=80";

export default function LoginPage() {
  const router = useRouter();
  const { login, user, authReady } = useRestaurant();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [focused, setFocused] = useState<"email" | "password" | null>(null);

  useEffect(() => {
    if (authReady && user) {
      router.replace(postLoginPath(user));
    }
  }, [authReady, user, router]);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.add("servora-scroll");
    return () => root.classList.remove("servora-scroll");
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsLoading(true);
    try {
      const session = await login(email, password);
      router.replace(postLoginPath(session));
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
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-[#0A0C0B] text-[#F7F2EA]">
        <motion.div
          className="h-10 w-10 rounded-full border-2 border-white/10 border-t-[#E8B84A]"
          animate={{ rotate: 360 }}
          transition={{ duration: 0.9, repeat: Infinity, ease: "linear" }}
        />
        <p className="text-sm font-medium text-white/60">
          {user ? "Opening your workspace…" : "Loading…"}
        </p>
      </div>
    );
  }

  return (
    <div className="relative min-h-screen overflow-x-clip bg-[#0A0C0B] text-[#F7F2EA]">
      <SparkCursor />

      {/* Ambient mesh */}
      <div className="pointer-events-none absolute inset-0">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={BG} alt="" className="h-full w-full object-cover opacity-40" />
        <div className="absolute inset-0 bg-[#0A0C0B]/70" />
        <div className="absolute inset-0 bg-[linear-gradient(125deg,rgba(255,107,74,0.28)_0%,transparent_40%,rgba(46,196,182,0.2)_75%,rgba(232,184,74,0.22)_100%)] mix-blend-soft-light" />
        <motion.div
          aria-hidden
          className="absolute -left-20 top-20 h-72 w-72 rounded-full bg-[#FF6B4A]/30 blur-[100px]"
          animate={{ x: [0, 30, 0], y: [0, 20, 0] }}
          transition={{ duration: 12, repeat: Infinity, ease: "easeInOut" }}
        />
        <motion.div
          aria-hidden
          className="absolute -right-16 bottom-24 h-80 w-80 rounded-full bg-[#2EC4B6]/25 blur-[110px]"
          animate={{ x: [0, -40, 0], y: [0, -25, 0] }}
          transition={{ duration: 14, repeat: Infinity, ease: "easeInOut" }}
        />
      </div>

      <header className="relative z-20 flex items-center justify-between px-5 py-5 sm:px-8">
        <Link href="/" className="transition hover:opacity-90">
          <ServoraLogo size={34} withWordmark priority />
        </Link>
        <Link
          href="/explore"
          className="text-sm text-white/55 transition hover:text-white"
        >
          Browse restaurants
        </Link>
      </header>

      <div className="relative z-10 mx-auto grid min-h-[calc(100svh-5rem)] max-w-6xl items-center gap-10 px-5 pb-12 sm:px-8 lg:grid-cols-2 lg:gap-16">
        {/* Brand panel */}
        <motion.div
          initial={{ opacity: 0, x: -28 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.75, ease: SERVORA_EASE }}
          className="hidden lg:block"
        >
          <p className="font-[family-name:var(--font-display)] text-5xl font-bold leading-[1.05] tracking-tight xl:text-6xl">
            <span className="bg-gradient-to-br from-[#FFF7E8] via-[#E8B84A] to-[#FF6B4A] bg-clip-text text-transparent">
              Sign in.
            </span>
            <br />
            <span className="text-white">Run the floor.</span>
          </p>
          <p className="mt-5 max-w-md text-sm leading-relaxed text-white/60">
            Kitchen boards, menus, and group oversight — one workspace for
            restaurant teams and Servora managers.
          </p>
          <ul className="mt-10 space-y-4">
            {[
              "Separate tools for every restaurant",
              "Live orders without the chat chaos",
              "Public restaurant pages with short links",
            ].map((line, i) => (
              <motion.li
                key={line}
                initial={{ opacity: 0, x: -12 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.35 + i * 0.1, duration: 0.5 }}
                className="flex items-center gap-3 text-sm text-white/70"
              >
                <span className="h-px w-8 bg-gradient-to-r from-[#E8B84A] to-transparent" />
                {line}
              </motion.li>
            ))}
          </ul>
        </motion.div>

        {/* Form card */}
        <Magnetic strength={10} className="w-full max-w-md justify-self-center lg:justify-self-end">
          <motion.div
            initial={{ opacity: 0, y: 32, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.7, ease: SERVORA_EASE }}
            className="relative overflow-hidden rounded-2xl border border-white/12 bg-[#121416]/85 shadow-[0_32px_90px_rgba(0,0,0,0.55)] backdrop-blur-xl"
          >
            <motion.div
              aria-hidden
              className="absolute inset-x-0 top-0 h-[2px]"
              style={{
                background:
                  "linear-gradient(90deg, #FF6B4A, #E8B84A, #2EC4B6, #FF6B4A)",
                backgroundSize: "200% 100%",
              }}
              animate={{ backgroundPosition: ["0% 0%", "100% 0%", "0% 0%"] }}
              transition={{ duration: 6, repeat: Infinity, ease: "linear" }}
            />

            <div className="px-7 pt-8 pb-2 text-center sm:px-8">
              <motion.div
                initial={{ scale: 0.8, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ delay: 0.15, type: "spring", stiffness: 320, damping: 18 }}
                className="mx-auto mb-4 flex justify-center"
              >
                <ServoraLogo size={56} priority />
              </motion.div>
              <p className="font-[family-name:var(--font-display)] text-xl font-bold text-white">
                Servora
              </p>
              <p className="mt-1 text-sm text-white/45">
                Team &amp; manager sign-in
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4 px-7 py-7 sm:px-8">
              <div>
                <label
                  htmlFor="servora-email"
                  className="mb-1.5 block text-xs font-medium text-white/45"
                >
                  Work email
                </label>
                <div
                  className={`relative rounded-xl border bg-white/[0.04] transition ${
                    focused === "email"
                      ? "border-[#E8B84A]/70 shadow-[0_0_0_3px_rgba(232,184,74,0.15)]"
                      : "border-white/10"
                  }`}
                >
                  <Mail className="pointer-events-none absolute top-1/2 left-3.5 z-[1] h-4 w-4 -translate-y-1/2 text-white/55" />
                  <input
                    id="servora-email"
                    type="email"
                    required
                    autoComplete="username"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    onFocus={() => setFocused("email")}
                    onBlur={() => setFocused(null)}
                    placeholder="you@yourrestaurant.com"
                    className="login-field w-full rounded-xl bg-transparent py-3.5 pr-4 pl-10 text-sm font-medium text-white placeholder:text-white/30 outline-none"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="servora-password"
                  className="mb-1.5 block text-xs font-medium text-white/45"
                >
                  Password
                </label>
                <div
                  className={`relative rounded-xl border bg-white/[0.04] transition ${
                    focused === "password"
                      ? "border-[#2EC4B6]/70 shadow-[0_0_0_3px_rgba(46,196,182,0.15)]"
                      : "border-white/10"
                  }`}
                >
                  <Lock className="pointer-events-none absolute top-1/2 left-3.5 z-[1] h-4 w-4 -translate-y-1/2 text-white/55" />
                  <input
                    id="servora-password"
                    type={showPass ? "text" : "password"}
                    required
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    onFocus={() => setFocused("password")}
                    onBlur={() => setFocused(null)}
                    placeholder="••••••••"
                    className="login-field w-full rounded-xl bg-transparent py-3.5 pr-12 pl-10 text-sm font-medium text-white placeholder:text-white/30 outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPass((v) => !v)}
                    className="absolute top-1/2 right-2.5 z-[1] -translate-y-1/2 rounded-lg border border-white/15 bg-[#0B1220]/75 p-1.5 text-[#E8B84A] shadow-sm transition hover:border-[#E8B84A]/40 hover:bg-[#0B1220] hover:text-[#F0C14A]"
                    aria-label={showPass ? "Hide password" : "Show password"}
                  >
                    {showPass ? (
                      <EyeOff className="h-4 w-4" strokeWidth={2.25} />
                    ) : (
                      <Eye className="h-4 w-4" strokeWidth={2.25} />
                    )}
                  </button>
                </div>
              </div>

              <AnimatePresence>
                {error ? (
                  <motion.p
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={{ opacity: 0, height: 0 }}
                    className="overflow-hidden rounded-xl border border-[#FF6B4A]/35 bg-[#FF6B4A]/10 px-3 py-2.5 text-xs font-medium text-[#FFB4A4]"
                  >
                    {error}
                  </motion.p>
                ) : null}
              </AnimatePresence>

              <motion.button
                type="submit"
                disabled={isLoading}
                whileHover={{ y: -1 }}
                whileTap={{ scale: 0.985 }}
                className="group relative flex w-full items-center justify-center gap-2 overflow-hidden rounded-xl bg-gradient-to-r from-[#FF6B4A] via-[#E8B84A] to-[#2EC4B6] py-3.5 text-sm font-bold text-[#0A0C0B] shadow-[0_14px_36px_rgba(232,184,74,0.28)] transition hover:brightness-110 disabled:opacity-60"
              >
                <motion.span
                  aria-hidden
                  className="absolute inset-0 -translate-x-full bg-white/25"
                  whileHover={{ translateX: "100%" }}
                  transition={{ duration: 0.55 }}
                />
                <span className="relative">
                  {isLoading ? "Signing in…" : "Sign in"}
                </span>
                <ArrowRight className="relative h-4 w-4 transition group-hover:translate-x-0.5" />
              </motion.button>
            </form>

            <p className="border-t border-white/8 px-7 py-4 text-center text-xs text-white/35 sm:px-8">
              Back to{" "}
              <Link href="/" className="text-[#E8B84A] transition hover:text-[#FF6B4A]">
                Servora
              </Link>
            </p>
          </motion.div>
        </Magnetic>
      </div>
    </div>
  );
}
