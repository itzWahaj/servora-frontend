"use client";

import { motion } from "motion/react";
import { LANDING_FOOD } from "@/lib/landing-images";

export function LandingHero() {
  return (
    <section className="relative isolate min-h-[100svh] overflow-hidden">
      <motion.div
        className="absolute inset-0"
        initial={{ scale: 1.08 }}
        animate={{ scale: 1 }}
        transition={{ duration: 2.4, ease: [0.22, 1, 0.36, 1] }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={LANDING_FOOD.hero}
          alt="The Foodie's Lounge dining atmosphere"
          className="h-full w-full object-cover object-center"
        />
      </motion.div>

      {/* Atmosphere overlays — keep food visible, protect mid-frame copy */}
      <div className="absolute inset-0 bg-gradient-to-b from-[#1A100C]/65 via-[#1A100C]/40 to-[#1A100C]/85" />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_80%_55%_at_50%_48%,rgba(26,16,12,0.72)_0%,rgba(26,16,12,0.28)_55%,rgba(26,16,12,0.55)_100%)]" />

      <div className="relative z-10 flex min-h-[100svh] flex-col items-center justify-center px-5 pb-24 pt-32 text-center sm:px-8 sm:pb-28">
        <div className="max-w-3xl px-4 py-6 sm:px-8 sm:py-8">
          <motion.p
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.15 }}
            className="mb-3 font-[family-name:var(--font-display)] text-4xl font-bold leading-[1.05] tracking-tight text-white [text-shadow:0_4px_28px_rgba(0,0,0,0.75)] sm:mb-4 sm:text-6xl md:text-7xl lg:text-8xl"
          >
            The Foodie&apos;s Lounge
          </motion.p>

          <motion.h1
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.35 }}
            className="text-base font-medium text-white [text-shadow:0_2px_16px_rgba(0,0,0,0.65)] sm:text-xl md:text-2xl"
          >
            Plates worth lingering over
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.5 }}
            className="mx-auto mt-4 max-w-md text-sm leading-relaxed text-white/92 [text-shadow:0_2px_14px_rgba(0,0,0,0.6)] sm:text-base"
          >
            An open-kitchen lounge where fire, spice, and slow craft meet every
            night.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.7 }}
            className="mt-8 flex flex-wrap items-center justify-center gap-3 sm:mt-10 sm:gap-4"
          >
            <a
              href="#menu"
              onClick={(e) => {
                e.preventDefault();
                window.dispatchEvent(new CustomEvent("open-landing-menu"));
              }}
              className="inline-flex h-11 items-center justify-center rounded-md bg-[#D9A51C] px-6 text-sm font-semibold text-[#1A100C] shadow-[0_8px_24px_rgba(0,0,0,0.35)] transition hover:bg-[#E8B82A] sm:px-7"
            >
              See the menu
            </a>
            <a
              href="#hours"
              className="inline-flex h-11 items-center justify-center rounded-md border border-white/55 bg-[#1A100C]/55 px-6 text-sm font-semibold text-white shadow-[0_8px_24px_rgba(0,0,0,0.25)] backdrop-blur-sm transition hover:border-white/75 hover:bg-[#1A100C]/75 sm:px-7"
            >
              Plan a visit
            </a>
          </motion.div>
        </div>
      </div>

      <motion.div
        aria-hidden
        className="absolute bottom-8 left-1/2 h-10 w-px -translate-x-1/2 bg-gradient-to-b from-white/55 to-transparent"
        initial={{ scaleY: 0, opacity: 0 }}
        animate={{ scaleY: 1, opacity: 1 }}
        transition={{ delay: 1.1, duration: 0.8 }}
        style={{ originY: 0 }}
      />
    </section>
  );
}
