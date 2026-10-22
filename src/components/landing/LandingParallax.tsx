"use client";

import { HeroParallax } from "@/components/ui/hero-parallax";
import { PARALLAX_DISHES } from "@/lib/landing-images";

export function LandingParallax() {
  return (
    <div className="bg-[#FFFCF7]">
      <HeroParallax
        products={PARALLAX_DISHES}
        title={
          <>
            Signature
            <br />
            plates in motion
          </>
        }
        description="Scroll to send our favorites drifting past — the same dishes that leave the pass every service at The Foodie's Lounge."
      />
    </div>
  );
}
