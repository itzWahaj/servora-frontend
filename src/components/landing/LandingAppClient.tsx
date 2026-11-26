"use client";

import Link from "next/link";
import Image from "next/image";
import { motion } from "motion/react";
import { ArrowLeft, Download, Smartphone, ShieldAlert } from "lucide-react";
import { useTenantPublic } from "@/lib/tenant-public-context";

function isRemote(url: string) {
  return /^https?:\/\//i.test(url);
}

export function LandingAppClient() {
  const { restaurant, links, basePath } = useTenantPublic();
  const apk = links.apkPath;
  const version = links.apkVersion;
  const isApkFile = apk ? /\.apk(\?|$)/i.test(apk) : false;

  return (
    <main className="min-h-screen bg-[#FFFCF7] text-[#2B1A15]">
      <div className="relative isolate overflow-hidden">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_70%_50%_at_50%_-10%,rgba(217,165,28,0.22),transparent_55%),linear-gradient(180deg,#1A100C_0%,#3A2018_42%,#FFFCF7_78%)]"
        />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={links.coverUrl}
          alt=""
          className="pointer-events-none absolute inset-x-0 top-0 h-[52vh] w-full object-cover opacity-35 blur-sm"
        />
        <div className="pointer-events-none absolute inset-x-0 top-0 h-[52vh] bg-gradient-to-b from-[#1A100C]/55 via-[#1A100C]/35 to-[#FFFCF7]" />

        <div className="relative mx-auto max-w-lg px-5 pb-16 pt-8 sm:px-8">
          <Link
            href={basePath}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-white/75 transition hover:text-[#D9A51C]"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to {restaurant.name}
          </Link>

          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45 }}
            className="mt-10 rounded-3xl border border-[#E9DED5] bg-white/95 p-6 shadow-[0_24px_60px_rgba(26,16,12,0.18)] sm:p-8"
          >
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
            <h1 className="mt-1 text-center font-[family-name:var(--font-display)] text-2xl font-bold text-[#2B1A15] sm:text-3xl">
              Order from your phone
            </h1>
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
                      Sideloaded restaurant apps often show this warning until
                      they are listed on the Play Store.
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
                  You can still order from the website.
                </p>
                <Link
                  href={`${basePath}/order`}
                  className="mt-5 inline-flex text-sm font-semibold text-[#D9A51C] transition hover:text-[#3A2018]"
                >
                  Order online
                </Link>
              </div>
            )}
          </motion.div>
        </div>
      </div>
    </main>
  );
}
