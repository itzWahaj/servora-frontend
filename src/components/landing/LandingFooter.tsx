"use client";

import Image from "next/image";
import Link from "next/link";
import { motion } from "motion/react";
import { Download, MapPin } from "lucide-react";
import { useTenantPublic } from "@/lib/tenant-public-context";

function openLandingMenu() {
  window.dispatchEvent(new Event("open-landing-menu"));
}

const links = [
  { href: "#story", label: "Story" },
  { href: "#kitchen", label: "Kitchen" },
  { href: "#hours", label: "Visit" },
];

function FacebookIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden>
      <path d="M14 8h3V4.5A30 30 0 0 0 13.5 4C10.6 4 9 5.8 9 9.1V12H6v4h3v8h4v-8h3.2L17 12h-4V9.4c0-1.1.3-1.4 1-1.4Z" />
    </svg>
  );
}

function InstagramIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      className={className}
      aria-hidden
    >
      <rect x="3.5" y="3.5" width="17" height="17" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
    </svg>
  );
}

function isRemoteLogo(url: string) {
  return /^https?:\/\//i.test(url);
}

export function LandingFooter() {
  const { restaurant, links: tenant, basePath } = useTenantPublic();

  return (
    <footer className="relative overflow-hidden bg-[#1A100C] text-white">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#D9A51C]/50 to-transparent"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute -top-24 left-1/2 h-48 w-[36rem] -translate-x-1/2 rounded-full bg-[#D9A51C]/10 blur-3xl"
      />

      <div className="relative mx-auto max-w-5xl px-6 pt-16 pb-8">
        <div className="flex flex-col items-center text-center">
          <Link
            href={basePath}
            aria-label={`${restaurant.name} home`}
            className="group inline-flex flex-col items-center"
          >
            <motion.span
              whileHover={{ scale: 1.06, rotate: -2 }}
              whileTap={{ scale: 0.96 }}
              transition={{ type: "spring", stiffness: 360, damping: 18 }}
              className="flex h-24 w-24 items-center justify-center overflow-hidden rounded-full bg-white p-2 shadow-[0_12px_32px_rgba(0,0,0,0.35)] ring-2 ring-[#D9A51C]/80 sm:h-28 sm:w-28 sm:p-2.5"
            >
              {isRemoteLogo(tenant.logoUrl) ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={tenant.logoUrl}
                  alt={restaurant.name}
                  className="h-full w-full object-contain"
                />
              ) : (
                <Image
                  src={tenant.logoUrl}
                  alt={restaurant.name}
                  width={112}
                  height={112}
                  className="h-full w-full object-contain"
                />
              )}
            </motion.span>
            <span className="sr-only">{restaurant.name}</span>
          </Link>

          {tenant.mapsUrl ? (
            <a
              href={tenant.mapsUrl}
              target="_blank"
              rel="noreferrer"
              className="mt-6 inline-flex max-w-md items-center justify-center gap-2 text-sm text-white/65 transition hover:text-[#D9A51C]"
            >
              <MapPin className="h-4 w-4 shrink-0 text-[#D9A51C]" />
              <span>{tenant.address}</span>
            </a>
          ) : (
            <p className="mt-6 inline-flex max-w-md items-center justify-center gap-2 text-sm text-white/65">
              <MapPin className="h-4 w-4 shrink-0 text-[#D9A51C]" />
              <span>{tenant.address}</span>
            </p>
          )}

          <nav className="mt-8 flex flex-wrap items-center justify-center gap-x-7 gap-y-3 text-sm text-white/70">
            <button
              type="button"
              onClick={openLandingMenu}
              className="cursor-pointer bg-transparent transition hover:text-[#D9A51C]"
            >
              Menu
            </button>
            {restaurant.is_accepting_orders ? (
              <Link
                href={`${basePath}/order`}
                className="transition hover:text-[#D9A51C]"
              >
                Order online
              </Link>
            ) : null}
            {links.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="transition hover:text-[#D9A51C]"
              >
                {link.label}
              </Link>
            ))}
            {tenant.apkPath ? (
              <a
                href={tenant.apkPath}
                {...(/\.apk(\?|$)/i.test(tenant.apkPath)
                  ? { download: `${restaurant.slug}.apk` }
                  : {})}
                className="inline-flex items-center gap-1.5 transition hover:text-[#D9A51C]"
              >
                <Download className="h-3.5 w-3.5" />
                App
              </a>
            ) : null}
          </nav>

          <div className="mt-8 flex items-center gap-3">
            {tenant.facebookUrl ? (
              <a
                href={tenant.facebookUrl}
                target="_blank"
                rel="noreferrer"
                aria-label="Facebook"
                className="flex h-10 w-10 items-center justify-center rounded-full border border-white/15 text-white/70 transition hover:border-[#D9A51C]/50 hover:text-[#D9A51C]"
              >
                <FacebookIcon className="h-4 w-4" />
              </a>
            ) : null}
            {tenant.instagramUrl ? (
              <a
                href={tenant.instagramUrl}
                target="_blank"
                rel="noreferrer"
                aria-label="Instagram"
                className="flex h-10 w-10 items-center justify-center rounded-full border border-white/15 text-white/70 transition hover:border-[#D9A51C]/50 hover:text-[#D9A51C]"
              >
                <InstagramIcon className="h-4 w-4" />
              </a>
            ) : null}
            {tenant.mapsUrl ? (
              <a
                href={tenant.mapsUrl}
                target="_blank"
                rel="noreferrer"
                aria-label="Google Maps location"
                className="flex h-10 w-10 items-center justify-center rounded-full border border-white/15 text-white/70 transition hover:border-[#D9A51C]/50 hover:text-[#D9A51C]"
              >
                <MapPin className="h-4 w-4" />
              </a>
            ) : null}
          </div>
        </div>

        <div className="mt-12 h-px w-full bg-gradient-to-r from-transparent via-white/20 to-transparent" />

        <div className="mt-6 flex w-full flex-col items-center justify-between gap-2 text-center text-xs text-white/45 sm:flex-row sm:text-left">
          <p>
            © 2026 {restaurant.name}. Powered by{" "}
            <Link href="/" className="text-white/60 transition hover:text-[#D9A51C]">
              Servora
            </Link>
            .
          </p>
          <p>Open daily · Kitchen until late</p>
        </div>
      </div>
    </footer>
  );
}
