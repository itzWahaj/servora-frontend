"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { Download, ShieldAlert, Smartphone } from "lucide-react";
import { useTenantPublic } from "@/lib/tenant-public-context";
import {
  customerLogout,
  fetchCustomerMe,
  type CustomerProfile,
} from "@/lib/customer-order-api";
import { isCustomerSignedIn } from "@/lib/customer-session";
import { CustomerAccountChrome } from "@/components/order/CustomerAccountChrome";
import { CustomerAuthGate } from "@/components/order/CustomerAuthGate";
import { CustomerProfileModal } from "@/components/order/CustomerProfileModal";
import {
  getFulfillmentPrefs,
  type FulfillmentPrefs,
} from "@/lib/fulfillment-prefs";

function isRemote(url: string) {
  return /^https?:\/\//i.test(url);
}

export function CustomerAppClient() {
  const { restaurant, links } = useTenantPublic();
  const [customer, setCustomer] = useState<CustomerProfile | null>(null);
  const [authOpen, setAuthOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [fulfillment, setFulfillment] = useState<FulfillmentPrefs | null>(null);

  const apk = links.apkPath;
  const version = links.apkVersion;
  const isApkFile = apk ? /\.apk(\?|$)/i.test(apk) : false;

  useEffect(() => {
    setFulfillment(getFulfillmentPrefs(restaurant.id));
  }, [restaurant.id]);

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

  return (
    <div className="min-h-screen bg-[#FFFCF7] text-[#2B1A15]">
      <CustomerAccountChrome
        title="Get the app"
        subtitle={restaurant.name}
        customer={customer}
        active="app"
        onOpenProfile={() => setProfileOpen(true)}
        onOpenAuth={() => setAuthOpen(true)}
      />

      <div className="mx-auto max-w-lg px-4 py-8 sm:py-10">
        <div className="rounded-3xl border border-[#E9DED5] bg-white p-6 shadow-[0_16px_40px_rgba(26,16,12,0.08)] sm:p-8">
          <div className="mx-auto flex h-16 w-16 items-center justify-center overflow-hidden rounded-full border-2 border-[#D9A51C] bg-[#FFFCF7] p-1">
            {isRemote(links.logoUrl) ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={links.logoUrl}
                alt=""
                className="h-full w-full object-contain"
              />
            ) : (
              <Image
                src={links.logoUrl}
                alt=""
                width={64}
                height={64}
                className="h-full w-full object-contain"
              />
            )}
          </div>

          <p className="mt-4 text-center text-xs font-semibold tracking-[0.16em] text-[#806D63] uppercase">
            Mobile app
          </p>
          <h2 className="mt-1 text-center font-[family-name:var(--font-display)] text-2xl font-bold text-[#2B1A15]">
            Order from your phone
          </h2>
          <p className="mx-auto mt-2 max-w-sm text-center text-sm leading-relaxed text-[#806D63]">
            Install the {restaurant.name} Android app for menus, ordering, and
            updates on the go.
          </p>

          {apk ? (
            <div className="mt-7 space-y-4">
              <a
                href={apk}
                {...(isApkFile
                  ? { download: `${restaurant.slug}.apk` }
                  : { target: "_blank", rel: "noreferrer" })}
                className="flex w-full items-center justify-center gap-2 rounded-full bg-[#D9A51C] px-5 py-3.5 text-sm font-bold text-[#1A100C] shadow-[0_12px_28px_rgba(217,165,28,0.35)] transition hover:brightness-105"
              >
                <Download className="h-4 w-4" />
                {isApkFile ? "Download Android APK" : "Get the app"}
              </a>
              {version ? (
                <p className="text-center text-xs font-medium text-[#806D63]">
                  Version {version}
                </p>
              ) : null}
              <div className="rounded-2xl border border-[#E9DED5] bg-[#FFFCF7] px-4 py-3">
                <p className="flex items-start gap-2 text-xs leading-relaxed text-[#3A2018]">
                  <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#D9A51C]" />
                  <span>
                    If Play Protect blocks the install, tap{" "}
                    <span className="font-semibold">Install anyway</span>.
                  </span>
                </p>
              </div>
            </div>
          ) : (
            <div className="mt-7 rounded-2xl border border-dashed border-[#E9DED5] bg-[#FFFCF7] px-4 py-8 text-center">
              <Smartphone className="mx-auto h-8 w-8 text-[#806D63]" />
              <p className="mt-3 text-sm font-semibold text-[#2B1A15]">
                App coming soon
              </p>
              <p className="mt-1 text-xs text-[#806D63]">
                The Android download is not published for this restaurant yet.
              </p>
            </div>
          )}
        </div>
      </div>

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
  );
}
