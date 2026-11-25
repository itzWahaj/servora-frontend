"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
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
import { hasFulfillmentPrefs } from "@/lib/fulfillment-prefs";
import { FulfillmentGateModal } from "@/components/order/FulfillmentGateModal";

export function LandingPage() {
  const { restaurant, basePath } = useTenantPublic();
  const router = useRouter();
  const [fulfillOpen, setFulfillOpen] = useState(false);

  useEffect(() => {
    if (!restaurant.is_accepting_orders) return;
    if (hasFulfillmentPrefs(restaurant.id)) return;
    queueMicrotask(() => setFulfillOpen(true));
  }, [restaurant.id, restaurant.is_accepting_orders]);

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

      <FulfillmentGateModal
        open={fulfillOpen}
        onClose={() => setFulfillOpen(false)}
        onComplete={() => {
          setFulfillOpen(false);
          router.push(`${basePath}/order`);
        }}
      />
    </CustomerCartProvider>
  );
}
