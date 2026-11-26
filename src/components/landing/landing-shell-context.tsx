"use client";

import React, { createContext, useContext } from "react";
import type { CustomerProfile } from "@/lib/customer-order-api";
import type { FulfillmentPrefs } from "@/lib/fulfillment-prefs";

export type LandingShellContextValue = {
  customer: CustomerProfile | null;
  setCustomer: (customer: CustomerProfile | null) => void;
  fulfillment: FulfillmentPrefs | null;
  setFulfillment: (prefs: FulfillmentPrefs) => void;
  openFulfillment: () => void;
  openAuth: () => void;
  openProfile: () => void;
  fulfillOpen: boolean;
  gateBlocking: boolean;
};

const LandingShellContext = createContext<LandingShellContextValue | null>(
  null
);

export function LandingShellProvider({
  value,
  children,
}: {
  value: LandingShellContextValue;
  children: React.ReactNode;
}) {
  return (
    <LandingShellContext.Provider value={value}>
      {children}
    </LandingShellContext.Provider>
  );
}

export function useLandingShell() {
  const ctx = useContext(LandingShellContext);
  if (!ctx) {
    throw new Error("useLandingShell must be used within LandingShell");
  }
  return ctx;
}
