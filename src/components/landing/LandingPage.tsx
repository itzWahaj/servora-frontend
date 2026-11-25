"use client";

import { LandingNavbar } from "./LandingNavbar";
import { LandingHero } from "./LandingHero";
import { LandingMarquee } from "./LandingMarquee";
import { LandingParallax } from "./LandingParallax";
import { LandingMask } from "./LandingMask";
import { LandingCanvas } from "./LandingCanvas";
import { LandingCraftCards } from "./LandingCraftCards";
import { LandingTeam } from "./LandingTeam";
import { LandingVisit } from "./LandingVisit";
import { LandingFooter } from "./LandingFooter";
import { LandingReveal } from "./LandingReveal";
import { CustomerCartProvider } from "@/lib/customer-cart";
import { useTenantPublic } from "@/lib/tenant-public-context";

export function LandingPage() {
  const { restaurant } = useTenantPublic();
  return (
    <CustomerCartProvider restaurantId={restaurant.id}>
      <main className="min-h-screen overflow-x-clip bg-[#FFFCF7] text-[#2B1A15]">
        <LandingNavbar />
        <LandingHero />
        <LandingReveal>
          <LandingMarquee />
        </LandingReveal>
        {/* Parallax / mask own their motion — LandingReveal filter breaks mask-image */}
        <LandingParallax />
        <LandingMask />
        <LandingReveal delay={0.04}>
          <LandingCanvas />
        </LandingReveal>
        <LandingReveal>
          <LandingCraftCards />
        </LandingReveal>
        <LandingReveal delay={0.05}>
          <LandingTeam />
        </LandingReveal>
        <LandingReveal>
          <LandingVisit />
        </LandingReveal>
        <LandingReveal delay={0.03}>
          <LandingFooter />
        </LandingReveal>
      </main>
    </CustomerCartProvider>
  );
}
