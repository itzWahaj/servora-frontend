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
import { useTenantPublic } from "@/lib/tenant-public-context";
import {
  getFulfillmentPrefs,
  type FulfillmentPrefs,
} from "@/lib/fulfillment-prefs";
import { FulfillmentGateModal } from "@/components/order/FulfillmentGateModal";
import { CustomerAuthGate } from "@/components/order/CustomerAuthGate";
import { CustomerProfileModal } from "@/components/order/CustomerProfileModal";
import {
  customerLogout,
  fetchCustomerMe,
  type CustomerProfile,
} from "@/lib/customer-order-api";
import { isCustomerSignedIn } from "@/lib/customer-session";

export function LandingPage() {
  const { restaurant, links, basePath } = useTenantPublic();
  const router = useRouter();
  const [fulfillOpen, setFulfillOpen] = useState(false);
  const [fulfillment, setFulfillment] = useState<FulfillmentPrefs | null>(null);
  const [authOpen, setAuthOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [customer, setCustomer] = useState<CustomerProfile | null>(null);

  useEffect(() => {
    queueMicrotask(() => {
      const prefs = getFulfillmentPrefs(restaurant.id);
      if (prefs) {
        setFulfillment(prefs);
        setFulfillOpen(false);
        return;
      }
      if (restaurant.is_accepting_orders) {
        setFulfillOpen(true);
      }
    });
  }, [restaurant.id, restaurant.is_accepting_orders]);

  useEffect(() => {
    if (!isCustomerSignedIn()) return;
    void (async () => {
      try {
        setCustomer(await fetchCustomerMe());
      } catch {
        setCustomer(null);
      }
    })();
  }, []);

  // First-visit gate: keep the page light so parallax/canvas + blur don't OOM the tab
  const gateBlocking =
    fulfillOpen && !fulfillment && restaurant.is_accepting_orders;

  return (
    <>
      <main className="min-h-screen overflow-x-clip bg-[#FFFCF7] text-[#2B1A15]">
        <LandingNavbar
          fulfillment={fulfillment}
          customer={customer}
          onEditFulfillment={() => setFulfillOpen(true)}
          onOpenAuth={() => setAuthOpen(true)}
          onOpenProfile={() => setProfileOpen(true)}
        />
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
          </>
        )}
      </main>

      <FulfillmentGateModal
        open={fulfillOpen}
        required={!fulfillment && restaurant.is_accepting_orders}
        autoLocate={!fulfillment}
        onClose={() => setFulfillOpen(false)}
        onComplete={(prefs) => {
          setFulfillment(prefs);
          setFulfillOpen(false);
          router.push(`${basePath}/order`);
        }}
      />

      <CustomerAuthGate
        open={authOpen}
        onClose={() => setAuthOpen(false)}
        onAuthenticated={(profile) => {
          setCustomer(profile);
          setAuthOpen(false);
        }}
        restaurantName={restaurant.name}
        restaurantId={restaurant.id}
        fulfillment={fulfillment}
        pickupAddressFallback={
          links.address || `Pickup at ${restaurant.name}`
        }
        intent="account"
      />

      <CustomerProfileModal
        open={profileOpen}
        customer={customer}
        restaurantName={restaurant.name}
        onClose={() => setProfileOpen(false)}
        onSignOut={() => {
          void customerLogout();
          setCustomer(null);
        }}
      />
    </>
  );
}
