"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { LandingNavbar } from "./LandingNavbar";
import { useTenantPublic } from "@/lib/tenant-public-context";
import {
  getFulfillmentPrefs,
  saveFulfillmentPrefs,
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
import {
  LandingShellProvider,
  type LandingShellContextValue,
} from "@/components/landing/landing-shell-context";

export function LandingShell({ children }: { children: React.ReactNode }) {
  const { restaurant, links, basePath } = useTenantPublic();
  const router = useRouter();
  const [fulfillOpen, setFulfillOpen] = useState(false);
  const [fulfillment, setFulfillmentState] = useState<FulfillmentPrefs | null>(
    null
  );
  const [authOpen, setAuthOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [customer, setCustomer] = useState<CustomerProfile | null>(null);

  useEffect(() => {
    queueMicrotask(() => {
      const prefs = getFulfillmentPrefs(restaurant.id);
      if (prefs) {
        setFulfillmentState(prefs);
        setFulfillOpen(false);
        return;
      }
      if (restaurant.is_accepting_orders) {
        setFulfillOpen(true);
      }
    });
  }, [restaurant.id, restaurant.is_accepting_orders]);

  useEffect(() => {
    if (!isCustomerSignedIn()) {
      setCustomer(null);
      return;
    }
    let cancelled = false;
    void (async () => {
      try {
        const me = await fetchCustomerMe();
        if (!cancelled) setCustomer(me);
      } catch {
        if (!cancelled) setCustomer(null);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const setFulfillment = useCallback(
    (prefs: FulfillmentPrefs) => {
      saveFulfillmentPrefs(restaurant.id, prefs);
      setFulfillmentState(prefs);
    },
    [restaurant.id]
  );

  const openFulfillment = useCallback(() => setFulfillOpen(true), []);
  const openAuth = useCallback(() => setAuthOpen(true), []);
  const openProfile = useCallback(() => setProfileOpen(true), []);

  const ctx = useMemo<LandingShellContextValue>(
    () => ({
      customer,
      setCustomer,
      fulfillment,
      setFulfillment,
      openFulfillment,
      openAuth,
      openProfile,
      fulfillOpen,
      gateBlocking:
        fulfillOpen && !fulfillment && restaurant.is_accepting_orders,
    }),
    [
      customer,
      fulfillment,
      setFulfillment,
      openFulfillment,
      openAuth,
      openProfile,
      fulfillOpen,
      restaurant.is_accepting_orders,
    ]
  );

  return (
    <LandingShellProvider value={ctx}>
      <div className="min-h-screen overflow-x-clip bg-[#FFFCF7] text-[#2B1A15]">
        <LandingNavbar
          fulfillment={fulfillment}
          customer={customer}
          onEditFulfillment={openFulfillment}
          onOpenAuth={openAuth}
          onOpenProfile={openProfile}
        />

        {children}

        <FulfillmentGateModal
          open={fulfillOpen}
          required={!fulfillment && restaurant.is_accepting_orders}
          autoLocate={!fulfillment}
          onClose={() => setFulfillOpen(false)}
          onComplete={(prefs) => {
            setFulfillment(prefs);
            setFulfillOpen(false);
            router.push(`${basePath}/menu`);
          }}
          onBrowseLanding={(prefs) => {
            if (prefs) setFulfillment(prefs);
            setFulfillOpen(false);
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
      </div>
    </LandingShellProvider>
  );
}
