"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  motion,
  useReducedMotion,
  useScroll,
  useTransform,
} from "motion/react";
import { Download, ShieldAlert, Smartphone } from "lucide-react";
import { LandingNavbar } from "./LandingNavbar";
import { LandingFooter } from "./LandingFooter";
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

const EASE = [0.16, 1, 0.3, 1] as const;

function heroCtaClass(primary?: boolean) {
  return primary
    ? "group relative inline-flex h-12 items-center justify-center gap-2 overflow-hidden rounded-full bg-[#D9A51C] px-7 text-sm font-semibold text-[#1A100C] shadow-[0_10px_32px_rgba(0,0,0,0.4)] sm:px-8"
    : "group relative inline-flex h-12 items-center justify-center overflow-hidden rounded-full border border-white/50 bg-[#1A100C]/45 px-7 text-sm font-semibold text-white shadow-[0_10px_28px_rgba(0,0,0,0.28)] backdrop-blur-md sm:px-8";
}

export function LandingAppClient() {
  const { restaurant, links, basePath } = useTenantPublic();
  const router = useRouter();
  const reduce = useReducedMotion();
  const [ready, setReady] = useState(false);
  const [fulfillOpen, setFulfillOpen] = useState(false);
  const [fulfillment, setFulfillment] = useState<FulfillmentPrefs | null>(null);
  const [authOpen, setAuthOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [customer, setCustomer] = useState<CustomerProfile | null>(null);

  const apk = links.apkPath;
  const version = links.apkVersion;
  const isApkFile = apk ? /\.apk(\?|$)/i.test(apk) : false;

  const { scrollY } = useScroll();
  const parallaxY = useTransform(scrollY, [0, 500], [0, reduce ? 0 : 70]);
  const contentFade = useTransform(scrollY, [0, 280], [1, reduce ? 1 : 0.45]);
  const contentY = useTransform(scrollY, [0, 280], [0, reduce ? 0 : 28]);

  useEffect(() => {
    const id = window.requestAnimationFrame(() => setReady(true));
    return () => window.cancelAnimationFrame(id);
  }, []);

  useEffect(() => {
    queueMicrotask(() => {
      setFulfillment(getFulfillmentPrefs(restaurant.id));
    });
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
    <>
      <main className="min-h-screen overflow-x-clip bg-[#1A100C] text-white">
        <LandingNavbar
          fulfillment={fulfillment}
          customer={customer}
          onEditFulfillment={() => setFulfillOpen(true)}
          onOpenAuth={() => setAuthOpen(true)}
          onOpenProfile={() => setProfileOpen(true)}
        />

        <section className="relative isolate min-h-[100svh] overflow-hidden">
          <motion.div className="absolute inset-0" style={{ y: parallaxY }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={links.coverUrl}
              alt=""
              className="h-full w-full scale-105 object-cover object-center"
            />
          </motion.div>

          <div className="absolute inset-0 bg-gradient-to-b from-[#1A100C]/70 via-[#1A100C]/48 to-[#1A100C]/92" />
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_78%_55%_at_50%_45%,rgba(26,16,12,0.5)_0%,rgba(26,16,12,0.2)_52%,rgba(26,16,12,0.7)_100%)]" />

          {!reduce ? (
            <motion.div
              aria-hidden
              className="pointer-events-none absolute inset-0"
              initial={{ opacity: 0, x: "-35%" }}
              animate={{ opacity: [0, 0.5, 0], x: ["-35%", "10%", "55%"] }}
              transition={{ duration: 2.4, delay: 0.15, ease: EASE }}
              style={{
                background:
                  "linear-gradient(105deg, transparent 35%, rgba(217,165,28,0.18) 48%, transparent 62%)",
              }}
            />
          ) : null}

          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 opacity-[0.07] mix-blend-overlay"
            style={{
              backgroundImage:
                "url(\"data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")",
            }}
          />

          <motion.div
            className="relative z-10 flex min-h-[100svh] flex-col items-center justify-center px-5 pb-24 pt-32 text-center sm:px-8"
            style={{ opacity: contentFade, y: contentY }}
          >
            <div className="max-w-2xl px-2 sm:px-6">
              <motion.div
                aria-hidden
                className="mx-auto mb-6 h-px w-16 origin-center bg-gradient-to-r from-transparent via-[#D9A51C] to-transparent sm:mb-8 sm:w-24"
                initial={reduce ? false : { scaleX: 0, opacity: 0 }}
                animate={ready ? { scaleX: 1, opacity: 1 } : undefined}
                transition={{ duration: 0.9, delay: 0.1, ease: EASE }}
              />

              <motion.p
                initial={reduce ? false : { opacity: 0, y: 20 }}
                animate={ready ? { opacity: 1, y: 0 } : undefined}
                transition={{ duration: 0.7, delay: 0.18, ease: EASE }}
                className="text-[11px] font-semibold tracking-[0.28em] text-[#D9A51C] uppercase"
              >
                Mobile app
              </motion.p>

              <motion.h1
                initial={
                  reduce
                    ? false
                    : { opacity: 0, y: 28, filter: "blur(8px)" }
                }
                animate={
                  ready
                    ? { opacity: 1, y: 0, filter: "blur(0px)" }
                    : undefined
                }
                transition={{ duration: 0.85, delay: 0.28, ease: EASE }}
                className="mt-3 font-[family-name:var(--font-display)] text-4xl font-bold leading-[1.05] tracking-tight text-white [text-shadow:0_4px_32px_rgba(0,0,0,0.78)] sm:text-6xl md:text-7xl"
              >
                Order from your phone
              </motion.h1>

              <motion.p
                initial={reduce ? false : { opacity: 0, y: 14 }}
                animate={ready ? { opacity: 1, y: 0 } : undefined}
                transition={{ duration: 0.65, delay: 0.48, ease: EASE }}
                className="mx-auto mt-4 max-w-md text-sm leading-relaxed text-white/90 [text-shadow:0_2px_14px_rgba(0,0,0,0.55)] sm:text-base"
              >
                Install the {restaurant.name} Android app for menus, ordering,
                and updates on the go.
              </motion.p>

              <motion.div
                initial={reduce ? false : { opacity: 0, y: 16 }}
                animate={ready ? { opacity: 1, y: 0 } : undefined}
                transition={{ duration: 0.6, delay: 0.64, ease: EASE }}
                className="mt-9 flex flex-col items-center gap-3 sm:mt-11"
              >
                {apk ? (
                  <>
                    <a
                      href={apk}
                      {...(isApkFile
                        ? { download: `${restaurant.slug}.apk` }
                        : { target: "_blank", rel: "noreferrer" })}
                      data-interactive
                      className={heroCtaClass(true)}
                    >
                      <span
                        aria-hidden
                        className="pointer-events-none absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/35 to-transparent transition-transform duration-700 ease-out group-hover:translate-x-full"
                      />
                      <Download className="relative z-10 h-4 w-4" />
                      <span className="relative z-10">
                        {isApkFile
                          ? "Download Android APK"
                          : "Get the app"}
                      </span>
                    </a>
                    {version ? (
                      <p className="text-xs font-medium text-white/55">
                        Version {version}
                      </p>
                    ) : null}
                    <p className="mt-1 flex max-w-sm items-start gap-2 rounded-2xl border border-white/15 bg-[#1A100C]/45 px-4 py-3 text-left text-xs leading-relaxed text-white/75 backdrop-blur-md">
                      <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#D9A51C]" />
                      <span>
                        If Play Protect blocks the install, tap{" "}
                        <span className="font-semibold text-white">
                          Install anyway
                        </span>
                        .
                      </span>
                    </p>
                  </>
                ) : (
                  <div className="rounded-2xl border border-white/15 bg-[#1A100C]/45 px-6 py-8 backdrop-blur-md">
                    <Smartphone className="mx-auto h-8 w-8 text-[#D9A51C]" />
                    <p className="mt-3 text-sm font-semibold text-white">
                      App coming soon
                    </p>
                    <p className="mx-auto mt-1 max-w-xs text-xs text-white/65">
                      The Android download is not published yet. You can still
                      order from the website.
                    </p>
                  </div>
                )}

                <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
                  {restaurant.is_accepting_orders ? (
                    <Link
                      href={`${basePath}/order`}
                      data-interactive
                      className={heroCtaClass(false)}
                    >
                      <span
                        aria-hidden
                        className="pointer-events-none absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/35 to-transparent transition-transform duration-700 ease-out group-hover:translate-x-full"
                      />
                      <span className="relative z-10">Order online</span>
                    </Link>
                  ) : null}
                  <Link
                    href={basePath}
                    data-interactive
                    className={heroCtaClass(false)}
                  >
                    <span
                      aria-hidden
                      className="pointer-events-none absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/35 to-transparent transition-transform duration-700 ease-out group-hover:translate-x-full"
                    />
                    <span className="relative z-10">Back to home</span>
                  </Link>
                </div>
              </motion.div>
            </div>
          </motion.div>
        </section>

        <LandingFooter />
      </main>

      <FulfillmentGateModal
        open={fulfillOpen}
        required={false}
        autoLocate={false}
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
