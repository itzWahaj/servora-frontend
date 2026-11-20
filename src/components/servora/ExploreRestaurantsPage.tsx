"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ArrowRight, MapPin, Search, Store, Utensils } from "lucide-react";
import type { PublicRestaurant } from "@/lib/tenant-public";
import { tenantLinks } from "@/lib/tenant-public";
import { ServoraLogo } from "@/components/servora/ServoraLogo";

type Props = {
  restaurants: PublicRestaurant[];
  error?: string | null;
};

const EASE = [0.22, 1, 0.36, 1] as const;

function RestaurantCard({
  restaurant,
  index,
  featured = false,
}: {
  restaurant: PublicRestaurant;
  index: number;
  featured?: boolean;
}) {
  const links = tenantLinks(restaurant);

  return (
    <motion.li
      layout
      initial={{ opacity: 0, y: 28 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.98 }}
      transition={{ duration: 0.55, delay: index * 0.05, ease: EASE }}
      className={featured ? "sm:col-span-2" : undefined}
    >
      <Link
        href={`/${restaurant.slug}`}
        className={`group relative flex h-full overflow-hidden rounded-[1.25rem] border border-[#3A2E24]/80 bg-[#1A1612] shadow-[0_20px_50px_rgba(0,0,0,0.35)] transition duration-300 hover:border-[#F0A202]/45 hover:shadow-[0_28px_64px_rgba(0,0,0,0.45)] ${
          featured ? "flex-col md:flex-row" : "flex-col"
        }`}
      >
        <div
          className={`relative overflow-hidden bg-[#120F0C] ${
            featured ? "h-56 md:h-auto md:w-[48%] md:min-h-[280px]" : "h-44"
          }`}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={links.coverUrl}
            alt=""
            className="h-full w-full object-cover transition duration-700 ease-out group-hover:scale-[1.06]"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#1A1612] via-[#1A1612]/25 to-transparent md:bg-gradient-to-r md:from-transparent md:via-transparent md:to-[#1A1612]/40" />

          <span
            className={`absolute top-3 right-3 rounded-lg px-2.5 py-1 text-[11px] font-semibold backdrop-blur-md ${
              restaurant.is_accepting_orders
                ? "bg-[#6A994E]/90 text-[#F4F7F0]"
                : "bg-[#2A241E]/90 text-[#B5A99A]"
            }`}
          >
            {restaurant.is_accepting_orders ? "Open for orders" : "Orders paused"}
          </span>

          <span className="absolute bottom-3 left-3 flex h-12 w-12 items-center justify-center overflow-hidden rounded-2xl border border-[#F0A202]/35 bg-[#1A1612]/85 p-1 shadow-lg backdrop-blur-sm">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={links.logoUrl}
              alt=""
              className="h-full w-full object-contain"
            />
          </span>
        </div>

        <div
          className={`flex flex-1 flex-col justify-between p-5 sm:p-6 ${
            featured ? "md:p-8" : ""
          }`}
        >
          <div>
            <p className="font-mono text-[11px] text-[#8A7A68]">
              /{restaurant.slug}
            </p>
            <h2
              className={`mt-1 font-[family-name:var(--font-display)] font-bold tracking-tight text-[#FBF6EE] ${
                featured ? "text-2xl sm:text-3xl" : "text-xl"
              }`}
            >
              {restaurant.name}
            </h2>
            <p
              className={`mt-2 text-sm leading-relaxed text-[#B5A99A] ${
                featured ? "line-clamp-3 max-w-xl" : "line-clamp-2"
              }`}
            >
              {links.description}
            </p>
            <p className="mt-4 flex items-start gap-2 text-sm text-[#8A7A68]">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#E85D04]" />
              <span className="line-clamp-2">{links.address}</span>
            </p>
          </div>

          <div className="mt-6 flex items-center justify-between gap-3 border-t border-[#3A2E24] pt-4">
            <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#F0A202] transition group-hover:text-[#E85D04]">
              Open guest site
              <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" />
            </span>
            {restaurant.phone ? (
              <span className="hidden text-xs text-[#8A7A68] sm:inline">
                {restaurant.phone}
              </span>
            ) : null}
          </div>
        </div>
      </Link>
    </motion.li>
  );
}

export function ExploreRestaurantsPage({ restaurants, error }: Props) {
  const [query, setQuery] = useState("");
  const [openOnly, setOpenOnly] = useState(false);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return restaurants.filter((r) => {
      if (openOnly && !r.is_accepting_orders) return false;
      if (!q) return true;
      const hay = `${r.name} ${r.slug} ${r.address} ${r.description}`.toLowerCase();
      return hay.includes(q);
    });
  }, [restaurants, query, openOnly]);

  const featured = filtered[0];
  const rest = filtered.slice(1);

  return (
    <main
      className="relative min-h-screen overflow-x-clip text-[#FBF6EE]"
      style={{
        background:
          "radial-gradient(ellipse 80% 50% at 10% -10%, rgba(232,93,4,0.18), transparent 50%), radial-gradient(ellipse 60% 40% at 100% 0%, rgba(240,162,2,0.12), transparent 45%), #120F0C",
      }}
    >
      {/* Soft paper grain */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-[0.04]"
        style={{
          backgroundImage:
            "url(\"data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")",
        }}
      />

      <header className="sticky top-0 z-30 border-b border-[#3A2E24]/60 bg-[#120F0C]/80 backdrop-blur-xl">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-3.5 sm:px-8">
          <Link href="/" className="transition hover:opacity-90">
            <ServoraLogo size={34} withWordmark priority />
          </Link>
          <div className="flex items-center gap-2 sm:gap-3">
            <Link
              href="/"
              className="hidden text-sm text-[#8A7A68] transition hover:text-[#FBF6EE] sm:inline"
            >
              Platform home
            </Link>
            <Link
              href="/login"
              className="inline-flex items-center gap-2 rounded-xl border border-[#3A2E24] bg-[#1A1612] px-3.5 py-2 text-sm font-medium text-[#FBF6EE] transition hover:border-[#F0A202]/50 hover:bg-[#221C16]"
            >
              Console
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </header>

      <section className="relative z-10 mx-auto max-w-6xl px-5 pb-24 pt-10 sm:px-8 sm:pt-14">
        <div className="grid gap-8 lg:grid-cols-[1.1fr_0.9fr] lg:items-end">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, ease: EASE }}
          >
            <p className="inline-flex items-center gap-2 text-sm font-medium text-[#E85D04]">
              <Utensils className="h-4 w-4" />
              Guest directory
            </p>
            <h1 className="mt-3 font-[family-name:var(--font-display)] text-4xl font-bold tracking-tight text-[#FBF6EE] sm:text-5xl md:text-6xl">
              Find a table
              <span className="block bg-gradient-to-r from-[#F0A202] to-[#E85D04] bg-clip-text text-transparent">
                worth lingering over
              </span>
            </h1>
            <p className="mt-4 max-w-lg text-sm leading-relaxed text-[#B5A99A] sm:text-base">
              Browse every active restaurant on Servora. Open a guest site for
              menus, hours, and directions — each place keeps its own kitchen
              and catalog.
            </p>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.12, ease: EASE }}
            className="rounded-2xl border border-[#3A2E24] bg-[#1A1612]/90 p-4 shadow-[0_16px_40px_rgba(0,0,0,0.3)] sm:p-5"
          >
            <label className="relative block">
              <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#8A7A68]" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search by name, area, or slug…"
                className="w-full rounded-xl border border-[#3A2E24] bg-[#120F0C] py-3 pr-4 pl-10 text-sm text-[#FBF6EE] placeholder:text-[#6E6256] outline-none transition focus:border-[#F0A202]/60 focus:shadow-[0_0_0_3px_rgba(240,162,2,0.12)]"
              />
            </label>
            <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => setOpenOnly((v) => !v)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  openOnly
                    ? "bg-[#6A994E] text-[#F4F7F0]"
                    : "bg-[#221C16] text-[#B5A99A] hover:text-[#FBF6EE]"
                }`}
              >
                {openOnly ? "Showing open only" : "All restaurants"}
              </button>
              <p className="text-xs text-[#8A7A68]">
                <span className="font-semibold text-[#F0A202]">
                  {filtered.length}
                </span>{" "}
                of {restaurants.length} listed
              </p>
            </div>
          </motion.div>
        </div>

        {/* Kinetic strip — directory own voice */}
        <div className="relative mt-10 overflow-hidden rounded-xl border border-[#3A2E24]/80 bg-[#1A1612]">
          <motion.div
            className="flex whitespace-nowrap py-2.5 text-xs font-medium tracking-[0.14em] text-[#8A7A68] uppercase"
            animate={{ x: ["0%", "-50%"] }}
            transition={{ duration: 32, repeat: Infinity, ease: "linear" }}
          >
            <span className="pr-10">
              Menus · Hours · Locations · Guest sites · Tenant kitchens ·{" "}
            </span>
            <span className="pr-10" aria-hidden>
              Menus · Hours · Locations · Guest sites · Tenant kitchens ·{" "}
            </span>
            <span className="pr-10" aria-hidden>
              Menus · Hours · Locations · Guest sites · Tenant kitchens ·{" "}
            </span>
            <span className="pr-10" aria-hidden>
              Menus · Hours · Locations · Guest sites · Tenant kitchens ·{" "}
            </span>
          </motion.div>
        </div>

        {error ? (
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="mt-8 rounded-xl border border-[#E85D04]/40 bg-[#E85D04]/10 px-4 py-3 text-sm text-[#FFB089]"
          >
            {error}
          </motion.p>
        ) : null}

        {!error && restaurants.length === 0 ? (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className="mt-14 rounded-2xl border border-dashed border-[#3A2E24] bg-[#1A1612]/60 px-6 py-20 text-center"
          >
            <Store className="mx-auto h-9 w-9 text-[#6E6256]" />
            <p className="mt-4 font-[family-name:var(--font-display)] text-2xl font-bold text-[#FBF6EE]">
              The directory is quiet
            </p>
            <p className="mx-auto mt-2 max-w-sm text-sm text-[#8A7A68]">
              When a platform admin provisions a restaurant, its guest site
              appears here for diners to discover.
            </p>
          </motion.div>
        ) : null}

        {!error && restaurants.length > 0 && filtered.length === 0 ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="mt-14 rounded-2xl border border-[#3A2E24] bg-[#1A1612] px-6 py-14 text-center"
          >
            <p className="font-[family-name:var(--font-display)] text-xl font-bold text-[#FBF6EE]">
              No matches
            </p>
            <p className="mt-2 text-sm text-[#8A7A68]">
              Try another search, or clear the open-only filter.
            </p>
            <button
              type="button"
              onClick={() => {
                setQuery("");
                setOpenOnly(false);
              }}
              className="mt-5 text-sm font-semibold text-[#F0A202] transition hover:text-[#E85D04]"
            >
              Reset filters
            </button>
          </motion.div>
        ) : null}

        <AnimatePresence mode="popLayout">
          {filtered.length > 0 ? (
            <motion.ul
              layout
              className="mt-10 grid gap-5 sm:grid-cols-2"
            >
              {featured ? (
                <RestaurantCard
                  key={featured.id}
                  restaurant={featured}
                  index={0}
                  featured
                />
              ) : null}
              {rest.map((restaurant, i) => (
                <RestaurantCard
                  key={restaurant.id}
                  restaurant={restaurant}
                  index={i + 1}
                />
              ))}
            </motion.ul>
          ) : null}
        </AnimatePresence>
      </section>

      <footer className="border-t border-[#3A2E24]/70 px-5 py-8 sm:px-8">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 text-center text-xs text-[#6E6256] sm:flex-row sm:text-left">
          <p>Guest directory · Powered by Servora</p>
          <div className="flex gap-5">
            <Link href="/" className="transition hover:text-[#F0A202]">
              Servora
            </Link>
            <Link href="/login" className="transition hover:text-[#E85D04]">
              Staff login
            </Link>
          </div>
        </div>
      </footer>
    </main>
  );
}
