"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ArrowLeft, ChevronDown } from "lucide-react";
import { useTenantPublic } from "@/lib/tenant-public-context";
import { useCustomerCart } from "@/lib/customer-cart";
import {
  getFulfillmentPrefs,
  saveFulfillmentPrefs,
  type FulfillmentPrefs,
} from "@/lib/fulfillment-prefs";
import {
  customerLogout,
  fetchCustomerMe,
  type CustomerProfile,
} from "@/lib/customer-order-api";
import { isCustomerSignedIn } from "@/lib/customer-session";
import { CustomerShellNav } from "@/components/order/CustomerShellNav";
import { CustomerAuthGate, type AuthIntent } from "@/components/order/CustomerAuthGate";
import { CustomerProfileModal } from "@/components/order/CustomerProfileModal";
import { FulfillmentGateModal } from "@/components/order/FulfillmentGateModal";
import {
  ShopShellProvider,
  type ShopShellContextValue,
} from "@/components/order/shop-shell-context";

function pageMeta(
  pathname: string,
  basePath: string,
  restaurantName: string
): { title: string; subtitle: string; backHref: string } {
  if (pathname.startsWith(`${basePath}/rewards`)) {
    return {
      title: "Rewards",
      subtitle: "Free meals for your points",
      backHref: `${basePath}/menu`,
    };
  }
  if (pathname.startsWith(`${basePath}/orders`)) {
    return {
      title: "Orders",
      subtitle: "Active & recent",
      backHref: `${basePath}/menu`,
    };
  }
  return {
    title: restaurantName,
    subtitle: "Online menu",
    backHref: basePath,
  };
}

function fulfillmentLabel(prefs: FulfillmentPrefs | null, restaurantName: string) {
  if (!prefs) {
    return {
      kind: "Set location",
      detail: "Choose pickup or delivery",
    };
  }
  if (prefs.orderType === "delivery") {
    return {
      kind: "Delivery to",
      detail:
        [prefs.address_line_1, prefs.address_line_2, prefs.city]
          .filter(Boolean)
          .join(", ") || prefs.city,
    };
  }
  return {
    kind: "Pickup at",
    detail: prefs.address_line_1 || restaurantName,
  };
}

export function ShopShell({ children }: { children: React.ReactNode }) {
  const { restaurant, links, basePath } = useTenantPublic();
  const { rewardPointsReserved } = useCustomerCart();
  const pathname = usePathname() || "";
  const router = useRouter();
  const meta = pageMeta(pathname, basePath, restaurant.name);

  const [customer, setCustomer] = useState<CustomerProfile | null>(null);
  const [fulfillment, setFulfillmentState] = useState<FulfillmentPrefs | null>(
    null
  );
  const [fulfillOpen, setFulfillOpen] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);
  const [authIntent, setAuthIntent] = useState<AuthIntent>("account");
  const [profileOpen, setProfileOpen] = useState(false);

  useEffect(() => {
    queueMicrotask(() => {
      setFulfillmentState(getFulfillmentPrefs(restaurant.id));
    });
  }, [restaurant.id]);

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
  }, [pathname]);

  const setFulfillment = useCallback(
    (prefs: FulfillmentPrefs) => {
      saveFulfillmentPrefs(restaurant.id, prefs);
      setFulfillmentState(prefs);
    },
    [restaurant.id]
  );

  const openFulfillment = useCallback(() => setFulfillOpen(true), []);
  const openAuth = useCallback((intent: AuthIntent = "account") => {
    setAuthIntent(intent);
    setAuthOpen(true);
  }, []);
  const openProfile = useCallback(() => setProfileOpen(true), []);

  const ctx = useMemo<ShopShellContextValue>(
    () => ({
      customer,
      setCustomer,
      fulfillment,
      setFulfillment,
      openFulfillment,
      openAuth,
      openProfile,
    }),
    [
      customer,
      fulfillment,
      setFulfillment,
      openFulfillment,
      openAuth,
      openProfile,
    ]
  );

  const fulfillUi = fulfillmentLabel(fulfillment, restaurant.name);

  return (
    <ShopShellProvider value={ctx}>
      <div className="min-h-screen overflow-x-hidden bg-[#FFFCF7] text-[#2B1A15]">
        <header className="sticky top-0 z-40 border-b border-[#E9DED5] bg-[#FFFCF7]/95 backdrop-blur">
          <div className="mx-auto max-w-6xl px-3 py-2.5 sm:px-4 sm:py-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex min-w-0 items-center gap-2 sm:gap-3">
                <Link
                  href={meta.backHref}
                  transitionTypes={["nav-back"]}
                  className="shrink-0 rounded-full border border-[#E9DED5] bg-white p-2"
                  aria-label="Back"
                >
                  <ArrowLeft className="h-4 w-4" />
                </Link>
                <div className="min-w-0">
                  <h1 className="truncate font-[family-name:var(--font-display)] text-base font-bold leading-tight sm:text-lg">
                    {meta.title}
                  </h1>
                  <p className="text-[10px] font-semibold tracking-[0.18em] text-[#D9A51C] uppercase">
                    {meta.subtitle}
                  </p>
                </div>
              </div>

              <CustomerShellNav
                customer={customer}
                onOpenProfile={openProfile}
                onOpenAuth={() => openAuth("account")}
              />
            </div>

            <button
              type="button"
              onClick={openFulfillment}
              className="mt-2 flex w-full items-center gap-2 rounded-2xl border border-[#E9DED5] bg-white px-3 py-2 text-left sm:mt-2.5"
            >
              <span className="min-w-0 flex-1">
                <span className="inline-flex items-center gap-0.5 text-xs font-bold capitalize text-[#2B1A15]">
                  {fulfillUi.kind}
                  <ChevronDown className="h-3.5 w-3.5 text-[#806D63]" />
                </span>
                <span className="mt-0.5 line-clamp-1 block text-[10px] leading-tight text-[#806D63]">
                  {fulfillUi.detail}
                </span>
              </span>
            </button>
          </div>
        </header>

        {children}

        <FulfillmentGateModal
          open={fulfillOpen}
          required={false}
          autoLocate={false}
          onClose={() => setFulfillOpen(false)}
          onComplete={(prefs) => {
            setFulfillment(prefs);
            setFulfillOpen(false);
            if (!pathname.startsWith(`${basePath}/menu`)) {
              router.push(`${basePath}/menu`);
            }
          }}
          onBrowseLanding={(prefs) => {
            if (prefs) setFulfillment(prefs);
            setFulfillOpen(false);
            router.push(basePath);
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
          intent={authIntent}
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
          reservedPoints={rewardPointsReserved}
        />
      </div>
    </ShopShellProvider>
  );
}
