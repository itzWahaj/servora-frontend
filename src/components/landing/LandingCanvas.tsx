"use client";

import { useState, type ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Clock3, Flame, GlassWater } from "lucide-react";
import { CanvasRevealEffect } from "@/components/ui/canvas-reveal-effect";
import { LANDING_FOOD } from "@/lib/landing-images";

function RevealCard({
  index,
  title,
  description,
  icon,
  image,
  colors,
  accent,
}: {
  index: string;
  title: string;
  description: string;
  icon: ReactNode;
  image: string;
  colors: number[][];
  accent: string;
}) {
  const [hovered, setHovered] = useState(false);

  return (
    <div
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      className="group/canvas relative h-[22rem] w-full overflow-hidden rounded-2xl border border-[#E9DED5] bg-[#FFFCF7] p-6 shadow-[0_14px_36px_rgba(58,32,24,0.08)] sm:h-96 sm:p-7"
    >
      {/* Idle atmosphere */}
      <div
        className="pointer-events-none absolute inset-0 transition duration-500 group-hover/canvas:opacity-0"
        style={{
          background: `radial-gradient(120% 90% at 8% 0%, ${accent} 0%, transparent 55%), linear-gradient(165deg, #FFFCF7 0%, #F5EDE4 52%, #E9DED5 100%)`,
        }}
      />

      {/* Ghosted photo — fills the empty mid area, soft enough to stay secondary */}
      <div
        aria-hidden
        className="pointer-events-none absolute -right-4 top-14 h-44 w-[70%] transition duration-500 group-hover/canvas:scale-105 group-hover/canvas:opacity-0 sm:h-52"
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={image}
          alt=""
          className="h-full w-full rounded-2xl object-cover opacity-35 mix-blend-multiply [mask-image:linear-gradient(to_left,black_40%,transparent_100%),linear-gradient(to_bottom,transparent_0%,black_25%,black_75%,transparent_100%)] [mask-composite:intersect] [-webkit-mask-composite:source-in]"
        />
      </div>

      <div className="pointer-events-none absolute -right-10 -top-8 h-36 w-36 rounded-full bg-[#D9A51C]/15 blur-3xl transition duration-500 group-hover/canvas:opacity-0" />

      <AnimatePresence>
        {hovered && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="absolute inset-0 h-full w-full"
          >
            <CanvasRevealEffect
              animationSpeed={2.4}
              containerClassName="bg-[#1A100C]"
              colors={colors}
              dotSize={3}
              showGradient
            />
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#1A100C] via-[#1A100C]/40 to-transparent" />
          </motion.div>
        )}
      </AnimatePresence>

      <div className="relative z-10 flex h-full flex-col">
        <div className="flex items-start justify-between gap-3">
          <span className="text-[11px] font-semibold tracking-[0.2em] text-[#806D63] uppercase transition group-hover/canvas:text-[#D9A51C]">
            {index}
          </span>
          <motion.span
            animate={hovered ? { scale: 1.08, rotate: -6 } : { scale: 1, rotate: 0 }}
            transition={{ type: "spring", stiffness: 320, damping: 18 }}
            className="flex h-12 w-12 items-center justify-center rounded-2xl border border-[#E9DED5] bg-white/80 text-[#3A2018] shadow-sm transition group-hover/canvas:border-[#D9A51C]/50 group-hover/canvas:bg-[#1A100C]/40 group-hover/canvas:text-[#D9A51C]"
          >
            {icon}
          </motion.span>
        </div>

        <div className="mt-auto">
          <h3 className="font-[family-name:var(--font-display)] text-2xl font-bold text-[#2B1A15] transition group-hover/canvas:text-white sm:text-3xl">
            {title}
          </h3>
          <p className="mt-2 max-w-xs text-sm leading-relaxed text-[#5C463C] transition group-hover/canvas:text-white/80">
            {description}
          </p>
          <p className="mt-4 text-[11px] font-medium tracking-[0.16em] text-[#D9A51C] uppercase opacity-0 transition duration-300 group-hover/canvas:opacity-100">
            Feel the heat
          </p>
        </div>
      </div>
    </div>
  );
}

const NIGHT_BEATS = [
  { time: "12:00", label: "Doors open" },
  { time: "19:30", label: "Peak service" },
  { time: "23:00", label: "Late kitchen" },
  { time: "00:30", label: "Last pour" },
];

export function LandingCanvas() {
  return (
    <section id="experience" className="relative overflow-hidden bg-[#F5EDE4] py-24">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-[0.045]"
        style={{
          backgroundImage:
            "url(\"data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%232B1A15' fill-opacity='1'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E\")",
        }}
      />
      <div
        aria-hidden
        className="pointer-events-none absolute -top-24 left-1/2 h-56 w-[40rem] -translate-x-1/2 rounded-full bg-[#D9A51C]/12 blur-3xl"
      />

      <div className="relative mx-auto mb-14 max-w-3xl px-6 text-center">
        <p className="text-[11px] font-semibold tracking-[0.22em] text-[#D9A51C] uppercase">
          The experience
        </p>
        <h2 className="mt-3 font-[family-name:var(--font-display)] text-3xl font-bold text-[#2B1A15] sm:text-5xl">
          The night unfolds
        </h2>
        <p className="mt-3 text-sm text-[#5C463C] sm:text-base">
          Hover each panel — espresso heat and gold sparks rise from the lounge.
        </p>
      </div>

      <div className="relative mx-auto grid max-w-6xl gap-4 px-4 md:grid-cols-3 md:gap-5">
        <RevealCard
          index="01 — Fire"
          title="Open fire"
          description="Live grill theater with a scent trail you follow to the bar."
          icon={<Flame className="h-5 w-5" />}
          image={LANDING_FOOD.steak}
          accent="rgba(217, 165, 28, 0.32)"
          colors={[
            [217, 165, 28],
            [232, 140, 48],
            [180, 70, 28],
          ]}
        />
        <RevealCard
          index="02 — Pour"
          title="Slow pour"
          description="Cocktails and coffee paced for conversation, not rush."
          icon={<GlassWater className="h-5 w-5" />}
          image={LANDING_FOOD.cocktail}
          accent="rgba(128, 109, 99, 0.26)"
          colors={[
            [128, 109, 99],
            [217, 165, 28],
            [90, 60, 45],
          ]}
        />
        <RevealCard
          index="03 — Late"
          title="Late kitchen"
          description="Orders stay alive until the last table wants one more plate."
          icon={<Clock3 className="h-5 w-5" />}
          image={LANDING_FOOD.kitchen}
          accent="rgba(58, 32, 24, 0.2)"
          colors={[
            [58, 32, 24],
            [217, 165, 28],
            [160, 90, 40],
          ]}
        />
      </div>

      <div className="relative mx-auto mt-12 max-w-6xl px-4">
        <div className="rounded-2xl border border-[#E9DED5] bg-[#FFFCF7]/75 px-5 py-5 shadow-[0_10px_28px_rgba(58,32,24,0.05)] backdrop-blur-sm sm:px-8 sm:py-6">
          <div className="mb-4 flex items-center justify-between gap-3">
            <p className="text-[11px] font-semibold tracking-[0.18em] text-[#806D63] uppercase">
              A night at the lounge
            </p>
            <p className="text-xs text-[#806D63]">Open daily · Kitchen until late</p>
          </div>
          <ol className="grid gap-4 sm:grid-cols-4">
            {NIGHT_BEATS.map((beat, i) => (
              <li key={beat.time} className="relative flex flex-col gap-1 sm:pl-0">
                {i < NIGHT_BEATS.length - 1 ? (
                  <span
                    aria-hidden
                    className="absolute top-[0.55rem] right-0 hidden h-px w-[calc(100%-4.5rem)] bg-gradient-to-r from-[#D9A51C]/70 to-[#E9DED5] sm:block"
                    style={{ left: "4.5rem" }}
                  />
                ) : null}
                <span className="relative z-10 w-fit rounded-full bg-[#F5EDE4] px-2.5 py-1 text-xs font-semibold tabular-nums text-[#3A2018]">
                  {beat.time}
                </span>
                <span className="text-sm font-medium text-[#2B1A15]">
                  {beat.label}
                </span>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
