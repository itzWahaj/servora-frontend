"use client";

import { AnimatedTooltip } from "@/components/ui/animated-tooltip";
import { KITCHEN_CREW } from "@/lib/landing-images";

export function LandingTeam() {
  return (
    <section id="kitchen" className="bg-[#F5EDE4] py-24">
      <div className="mx-auto max-w-3xl px-6 text-center">
        <h2 className="font-[family-name:var(--font-display)] text-3xl font-bold text-[#2B1A15] sm:text-5xl">
          Faces behind the pass
        </h2>
        <p className="mt-3 text-sm text-[#5C463C] sm:text-base">
          Hover a face to meet the crew that keeps the lounge humming.
        </p>
        <div className="mt-12 flex flex-row items-center justify-center">
          <AnimatedTooltip items={KITCHEN_CREW} />
        </div>
      </div>
    </section>
  );
}
