"use client";

import { useEffect } from "react";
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
import { useTenantPublic } from "@/lib/tenant-public-context";
import { useLandingShell } from "@/components/landing/landing-shell-context";

function scrollToHash() {
  const id = window.location.hash.replace(/^#/, "");
  if (!id) return;
  const el = document.getElementById(id);
  if (!el) return;
  window.requestAnimationFrame(() => {
    el.scrollIntoView({ behavior: "smooth", block: "start" });
  });
}

export function LandingPage() {
  const { links } = useTenantPublic();
  const { gateBlocking } = useLandingShell();

  useEffect(() => {
    if (gateBlocking) return;
    const t = window.setTimeout(scrollToHash, 80);
    const onHash = () => scrollToHash();
    window.addEventListener("hashchange", onHash);
    return () => {
      window.clearTimeout(t);
      window.removeEventListener("hashchange", onHash);
    };
  }, [gateBlocking]);

  return (
    <main className="min-h-screen overflow-x-clip bg-[#FFFCF7] text-[#2B1A15]">
      {gateBlocking ? (
        <div aria-hidden className="relative min-h-[100dvh] overflow-hidden bg-[#1A100C]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={links.coverUrl}
            alt=""
            className="absolute inset-0 h-full w-full scale-110 object-cover blur-2xl brightness-75"
          />
          <div className="absolute inset-0 bg-[#1A100C]/45" />
        </div>
      ) : (
        <>
          <LandingHero />
          <LandingReveal>
            <LandingMarquee />
          </LandingReveal>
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
        </>
      )}
    </main>
  );
}
