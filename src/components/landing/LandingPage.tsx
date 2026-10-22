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

export function LandingPage() {
  return (
    <main className="min-h-screen overflow-x-clip bg-[#FFFCF7] text-[#2B1A15]">
      <LandingNavbar />
      <LandingHero />
      <LandingMarquee />
      <LandingParallax />
      <LandingMask />
      <LandingCanvas />
      <LandingCraftCards />
      <LandingTeam />
      <LandingVisit />
      <LandingFooter />
    </main>
  );
}
