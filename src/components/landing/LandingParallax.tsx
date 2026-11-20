"use client";

import { HeroParallax } from "@/components/ui/hero-parallax";
import { PARALLAX_DISHES } from "@/lib/landing-images";
import { useTenantPublic } from "@/lib/tenant-public-context";

export function LandingParallax() {
  const { restaurant } = useTenantPublic();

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
        description={`Scroll to send our favorites drifting past — the same dishes that leave the pass every service at ${restaurant.name}.`}
      />
    </div>
  );
}
