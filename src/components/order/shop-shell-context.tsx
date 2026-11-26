"use client";

import React, { createContext, useContext } from "react";
import type { CustomerProfile } from "@/lib/customer-order-api";
import type { FulfillmentPrefs } from "@/lib/fulfillment-prefs";
import type { AuthIntent } from "@/components/order/CustomerAuthGate";

export type ShopShellContextValue = {
  customer: CustomerProfile | null;
  setCustomer: (customer: CustomerProfile | null) => void;
  fulfillment: FulfillmentPrefs | null;
  setFulfillment: (prefs: FulfillmentPrefs) => void;
  openFulfillment: () => void;
  openAuth: (intent?: AuthIntent) => void;
  openProfile: () => void;
};

const ShopShellContext = createContext<ShopShellContextValue | null>(null);

export function ShopShellProvider({
  value,
  children,
}: {
  value: ShopShellContextValue;
  children: React.ReactNode;
}) {
  return (
    <ShopShellContext.Provider value={value}>
      {children}
    </ShopShellContext.Provider>
  );
}

export function useShopShell() {
  const ctx = useContext(ShopShellContext);
  if (!ctx) {
    throw new Error("useShopShell must be used within ShopShell");
  }
  return ctx;
}

/** Optional — pages outside the shell return null */
export function useShopShellOptional() {
  return useContext(ShopShellContext);
}
