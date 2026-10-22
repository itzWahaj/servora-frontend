"use client";

import { ThreeDMarquee } from "@/components/ui/3d-marquee";
import { MARQUEE_IMAGES } from "@/lib/landing-images";

export function LandingMarquee() {
  return (
    <section id="menu" className="relative overflow-hidden bg-[#1A100C] py-24">
      <div className="mx-auto mb-12 max-w-3xl px-6 text-center">
        <h2 className="font-[family-name:var(--font-display)] text-3xl font-bold text-white sm:text-5xl">
          From the pass
        </h2>
        <p className="mt-3 text-sm text-white/60 sm:text-base">
          A rotating gallery of what leaves our kitchen every service.
        </p>
      </div>
      <div className="mx-auto max-w-7xl px-2">
        <ThreeDMarquee images={[...MARQUEE_IMAGES]} className="rounded-none" />
      </div>
    </section>
  );
}
