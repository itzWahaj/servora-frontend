"use client";

import { MaskContainer } from "@/components/ui/svg-mask-effect";

export function LandingMask() {
  return (
    <section id="story" className="relative">
      <MaskContainer
        className="h-[70vh] rounded-none"
        revealText={
          <p className="mx-auto max-w-3xl px-6 text-center text-2xl font-bold text-[#2B1A15] sm:text-4xl">
            Built for people who taste first and talk later — a lounge where the
            room softens and the plate takes center stage.
          </p>
        }
      >
        <span className="text-white dark:text-black">
          Hover to uncover what{" "}
          <span className="text-[#D9A51C]">Foodie&apos;s Lounge</span> is really
          about.
        </span>
      </MaskContainer>
    </section>
  );
}
