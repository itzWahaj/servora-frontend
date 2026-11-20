"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "motion/react";
import {
  Activity,
  AlertTriangle,
  Building2,
  CircleHelp,
  HeartPulse,
  Plus,
  RefreshCw,
  ScrollText,
  ShoppingBag,
  Users,
  Wallet,
  Zap,
  ArrowRight,
} from "lucide-react";
import { api } from "@/lib/api";
import {
  formatPkr,
  formatWhen,
  type PlatformOverview,
} from "@/lib/platform-types";
import { useRestaurant } from "@/lib/store";
import { ServoraLogo } from "@/components/servora/ServoraLogo";

const EASE = [0.22, 1, 0.36, 1] as const;

type KpiCard = {
  label: string;
  value: string;
  hint: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  accent: string;
};

function FadeIn({
  children,
  delay = 0,
  className,
}: {
  children: React.ReactNode;
  delay?: number;
  className?: string;
}) {
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay, ease: EASE }}
    >
      {children}
    </motion.div>
  );
}

export default function PlatformOverviewPage() {
  const { user } = useRestaurant();
  const [data, setData] = useState<PlatformOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [apiOk, setApiOk] = useState<boolean | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const overview = (await api.getPlatformOverview()) as PlatformOverview;
      setData(overview);
      setApiOk(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load overview");
      setData(null);
      setApiOk(false);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!user?.isPlatformAdmin) return;
    const id = window.setTimeout(() => {
      void load();
    }, 0);
    return () => window.clearTimeout(id);
  }, [user?.isPlatformAdmin, load]);

  if (!user?.isPlatformAdmin) {
    return (
      <div className="rounded-2xl border border-[#E9DED5] bg-white p-8 text-sm text-[#806D63]">
        Platform admin access required.
      </div>
    );
  }

  const cards: KpiCard[] = data
    ? [
        {
          label: "Restaurants",
          value: String(data.restaurants.total),
          hint: `${data.restaurants.active} active · ${data.restaurants.disabled} disabled · ${data.restaurants.paused} paused`,
          href: "/platform/restaurants",
          icon: Building2,
          accent: "from-[#FF6B4A]/20 to-transparent",
        },
        {
          label: "Active orders",
          value: String(data.orders.active),
          hint: `${data.orders.last_24h} placed in last 24h`,
          href: "/platform/restaurants?status=active",
          icon: ShoppingBag,
          accent: "from-[#E8B84A]/25 to-transparent",
        },
        {
          label: "Revenue (24h)",
          value: formatPkr(data.orders.revenue_24h),
          hint: "Delivered orders only",
          href: "/platform/restaurants",
          icon: Wallet,
          accent: "from-[#2EC4B6]/20 to-transparent",
        },
        {
          label: "Customers",
          value: String(data.users.customers),
          hint: `${data.users.staff_memberships} staff · ${data.users.platform_admins} platform · ${data.users.total ?? data.users.customers + data.users.staff_memberships} total`,
          href: "/platform/restaurants",
          icon: Users,
          accent: "from-[#7C5CFF]/15 to-transparent",
        },
      ]
    : [];

  const health = data?.restaurants.health_score ?? null;

  return (
    <div className="space-y-6">
      <FadeIn>
        <div className="relative overflow-hidden rounded-2xl border border-[#E9DED5] bg-gradient-to-br from-[#0E1210] via-[#161A18] to-[#1A1410] p-6 text-[#F7F2EA] shadow-[0_20px_50px_rgba(14,18,16,0.18)] sm:p-7">
          <div
            aria-hidden
            className="pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full bg-[#E8B84A]/20 blur-3xl"
          />
          <div
            aria-hidden
            className="pointer-events-none absolute -bottom-12 left-1/3 h-36 w-36 rounded-full bg-[#FF6B4A]/15 blur-3xl"
          />
          <div className="relative flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
            <div className="flex items-start gap-4">
              <ServoraLogo size={48} />
              <div>
                <p className="text-sm font-medium text-[#E8B84A]">Control plane</p>
                <h2 className="mt-0.5 font-[family-name:var(--font-display)] text-2xl font-bold tracking-tight sm:text-3xl">
                  Servora platform
                </h2>
                <p className="mt-1.5 max-w-lg text-sm text-white/55">
                  Live snapshot across all restaurant tenants. Click any KPI to
                  drill in.
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => void load()}
                className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-3.5 py-2 text-sm font-semibold text-white/90 transition hover:border-[#E8B84A]/45 hover:bg-white/10"
              >
                <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
                Refresh
              </button>
              <Link
                href="/platform/restaurants?new=1"
                className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-3.5 py-2 text-sm font-semibold text-white/90 transition hover:border-[#2EC4B6]/45 hover:bg-white/10"
              >
                <Plus className="h-4 w-4" />
                New restaurant
              </Link>
              <Link
                href="/platform/restaurants"
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#FF6B4A] via-[#E8B84A] to-[#2EC4B6] px-3.5 py-2 text-sm font-bold text-[#0A0C0B] transition hover:brightness-110"
              >
                Manage restaurants
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </div>
      </FadeIn>

      <FadeIn delay={0.06}>
        <div className="grid gap-3 md:grid-cols-2">
          <div className="flex gap-3 rounded-2xl border border-[#E9DED5] bg-white p-4 shadow-[0_8px_24px_rgba(58,32,24,0.04)]">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#FF6B4A]/12 text-[#FF6B4A]">
              <Zap className="h-4 w-4" />
            </div>
            <div>
              <p className="text-sm font-bold text-[#2B1A15]">
                Pause / Resume orders
              </p>
              <p className="mt-1 text-xs leading-relaxed text-[#806D63]">
                {data?.glossary?.pause ||
                  "Stops new customer orders only. Staff can still sign in and finish kitchen work. Tenant stays Active."}
              </p>
            </div>
          </div>
          <div className="flex gap-3 rounded-2xl border border-[#E9DED5] bg-white p-4 shadow-[0_8px_24px_rgba(58,32,24,0.04)]">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#806D63]/12 text-[#806D63]">
              <CircleHelp className="h-4 w-4" />
            </div>
            <div>
              <p className="text-sm font-bold text-[#2B1A15]">
                Disable / Enable tenant
              </p>
              <p className="mt-1 text-xs leading-relaxed text-[#806D63]">
                {data?.glossary?.disable ||
                  "Suspends the whole restaurant. Treat as offboarding / suspension — not the same as pausing orders."}
              </p>
            </div>
          </div>
        </div>
      </FadeIn>

      {error ? (
        <p className="rounded-xl border border-[#FF6B4A]/30 bg-[#FF6B4A]/10 px-3 py-2 text-sm text-[#C43C2C]">
          {error}
        </p>
      ) : null}

      {loading && !data ? (
        <div className="flex items-center gap-3 rounded-2xl border border-[#E9DED5] bg-white p-8 text-sm text-[#806D63]">
          <RefreshCw className="h-4 w-4 animate-spin text-[#E8B84A]" />
          Loading ops snapshot…
        </div>
      ) : null}

      {data ? (
        <>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
            <FadeIn delay={0.08} className="h-full">
              <Link
                href={
                  data.restaurants.paused || data.restaurants.disabled
                    ? "/platform/restaurants?status=paused"
                    : "/platform/restaurants?status=active"
                }
                className="group relative block h-full overflow-hidden rounded-2xl border border-[#E9DED5] bg-white p-5 shadow-[0_8px_24px_rgba(58,32,24,0.04)] transition hover:-translate-y-0.5 hover:border-[#E8B84A]/55 hover:shadow-[0_16px_36px_rgba(58,32,24,0.1)]"
              >
                <div className="absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-[#FF6B4A] via-[#E8B84A] to-[#2EC4B6]" />
                <div className="absolute inset-0 bg-gradient-to-br from-[#E8B84A]/10 to-transparent opacity-0 transition group-hover:opacity-100" />
                <div className="relative flex items-start justify-between gap-3">
                  <div>
                    <p className="text-[11px] font-semibold text-[#806D63]">
                      Tenant health
                    </p>
                    <p className="mt-2 font-[family-name:var(--font-display)] text-3xl font-bold text-[#2B1A15]">
                      {health ?? "—"}%
                    </p>
                    <p className="mt-1 text-xs text-[#806D63]">
                      {data.restaurants.healthy ?? 0} live ·{" "}
                      {data.restaurants.paused} paused ·{" "}
                      {data.restaurants.disabled} disabled
                    </p>
                  </div>
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#F5EDE4] text-[#3A2018] transition group-hover:bg-[#E8B84A]/20 group-hover:text-[#C4A35A]">
                    <HeartPulse className="h-5 w-5" />
                  </div>
                </div>
              </Link>
            </FadeIn>

            {cards.map((card, i) => {
              const Icon = card.icon;
              return (
                <FadeIn key={card.label} delay={0.1 + i * 0.04} className="h-full">
                  <Link
                    href={card.href}
                    className="group relative block h-full overflow-hidden rounded-2xl border border-[#E9DED5] bg-white p-5 shadow-[0_8px_24px_rgba(58,32,24,0.04)] transition hover:-translate-y-0.5 hover:border-[#E8B84A]/45 hover:shadow-[0_16px_36px_rgba(58,32,24,0.1)]"
                  >
                    <div
                      className={`pointer-events-none absolute inset-0 bg-gradient-to-br ${card.accent} opacity-0 transition group-hover:opacity-100`}
                    />
                    <div className="relative flex items-start justify-between gap-3">
                      <div>
                        <p className="text-[11px] font-semibold text-[#806D63]">
                          {card.label}
                        </p>
                        <p className="mt-2 font-[family-name:var(--font-display)] text-3xl font-bold text-[#2B1A15]">
                          {card.value}
                        </p>
                        <p className="mt-1 text-xs text-[#806D63]">{card.hint}</p>
                      </div>
                      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#F5EDE4] text-[#3A2018] transition group-hover:scale-105">
                        <Icon className="h-5 w-5" />
                      </div>
                    </div>
                  </Link>
                </FadeIn>
              );
            })}
          </div>

          <div className="grid gap-4 lg:grid-cols-3">
            <FadeIn delay={0.2}>
              <section className="h-full overflow-hidden rounded-2xl border border-[#E9DED5] bg-white shadow-[0_8px_24px_rgba(58,32,24,0.04)]">
                <div className="border-b border-[#E9DED5] bg-[#FFFCF7] px-5 py-3 text-xs font-semibold text-[#806D63]">
                  Quick actions
                </div>
                <div className="space-y-2 p-4">
                  {[
                    {
                      href: "/platform/restaurants?new=1",
                      icon: Plus,
                      label: "Provision restaurant",
                      color: "text-[#E8B84A]",
                    },
                    {
                      href: "/platform/restaurants?status=paused",
                      icon: AlertTriangle,
                      label: "Review paused tenants",
                      color: "text-[#FF6B4A]",
                    },
                    {
                      href: "/platform/audit",
                      icon: ScrollText,
                      label: "Open audit trail",
                      color: "text-[#2EC4B6]",
                    },
                  ].map((a) => {
                    const Icon = a.icon;
                    return (
                      <Link
                        key={a.href}
                        href={a.href}
                        className="flex items-center gap-3 rounded-xl border border-[#E9DED5] px-3 py-2.5 text-sm font-semibold text-[#2B1A15] transition hover:border-[#E8B84A]/40 hover:bg-[#FFFCF7]"
                      >
                        <Icon className={`h-4 w-4 ${a.color}`} />
                        {a.label}
                      </Link>
                    );
                  })}
                  <div className="rounded-xl border border-dashed border-[#E9DED5] px-3 py-2.5 text-xs text-[#806D63]">
                    API:{" "}
                    <span
                      className={
                        apiOk
                          ? "font-bold text-[#4D8A35]"
                          : "font-bold text-[#D9362B]"
                      }
                    >
                      {apiOk == null ? "…" : apiOk ? "Reachable" : "Unreachable"}
                    </span>
                    {data.generated_at
                      ? ` · synced ${formatWhen(data.generated_at)}`
                      : null}
                  </div>
                </div>
              </section>
            </FadeIn>

            <FadeIn delay={0.24}>
              <section className="h-full overflow-hidden rounded-2xl border border-[#E9DED5] bg-white shadow-[0_8px_24px_rgba(58,32,24,0.04)]">
                <div className="flex items-center gap-2 border-b border-[#E9DED5] bg-[#FFFCF7] px-5 py-3">
                  <AlertTriangle className="h-4 w-4 text-[#E8B84A]" />
                  <h3 className="text-xs font-semibold text-[#806D63]">
                    Needs attention
                  </h3>
                </div>
                {data.needs_attention.length === 0 ? (
                  <p className="p-5 text-sm text-[#806D63]">
                    All tenants look healthy.
                  </p>
                ) : (
                  <ul className="divide-y divide-[#E9DED5]">
                    {data.needs_attention.map((r) => (
                      <li
                        key={r.id}
                        className="flex items-center justify-between gap-3 px-5 py-3"
                      >
                        <div>
                          <Link
                            href={`/platform/restaurants/${r.id}`}
                            className="font-semibold text-[#2B1A15] hover:text-[#E8B84A]"
                          >
                            {r.name}
                          </Link>
                          <p className="text-xs text-[#806D63]">{r.slug}</p>
                        </div>
                        <div className="flex gap-1.5 text-[10px] font-bold uppercase">
                          {!r.is_active ? (
                            <span className="rounded-full bg-[#806D63]/15 px-2 py-1 text-[#806D63]">
                              Disabled
                            </span>
                          ) : null}
                          {r.is_active && !r.is_accepting_orders ? (
                            <span className="rounded-full bg-[#FF6B4A]/12 px-2 py-1 text-[#C43C2C]">
                              Orders paused
                            </span>
                          ) : null}
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            </FadeIn>

            <FadeIn delay={0.28}>
              <section className="h-full overflow-hidden rounded-2xl border border-[#E9DED5] bg-white shadow-[0_8px_24px_rgba(58,32,24,0.04)]">
                <div className="flex items-center gap-2 border-b border-[#E9DED5] bg-[#FFFCF7] px-5 py-3">
                  <Activity className="h-4 w-4 text-[#2EC4B6]" />
                  <h3 className="text-xs font-semibold text-[#806D63]">
                    Top restaurants (7d)
                  </h3>
                </div>
                {data.top_restaurants_7d.length === 0 ? (
                  <p className="p-5 text-sm text-[#806D63]">
                    No recent order volume.
                  </p>
                ) : (
                  <ul className="divide-y divide-[#E9DED5]">
                    {data.top_restaurants_7d.map((r) => (
                      <li
                        key={r.id}
                        className="flex items-center justify-between gap-3 px-5 py-3"
                      >
                        <Link
                          href={`/platform/restaurants/${r.id}`}
                          className="font-semibold text-[#2B1A15] hover:text-[#E8B84A]"
                        >
                          {r.name}
                        </Link>
                        <span className="rounded-lg bg-[#F5EDE4] px-2 py-1 text-xs font-bold text-[#3A2018]">
                          {r.order_count} orders
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            </FadeIn>
          </div>

          <FadeIn delay={0.32}>
            <section className="overflow-hidden rounded-2xl border border-[#E9DED5] bg-white shadow-[0_8px_24px_rgba(58,32,24,0.04)]">
              <div className="flex items-center justify-between border-b border-[#E9DED5] bg-[#FFFCF7] px-5 py-3">
                <h3 className="text-xs font-semibold text-[#806D63]">
                  Recent audit
                </h3>
                <Link
                  href="/platform/audit"
                  className="inline-flex items-center gap-1 text-xs font-bold text-[#3A2018] hover:text-[#E8B84A]"
                >
                  View all
                  <ArrowRight className="h-3 w-3" />
                </Link>
              </div>
              {data.recent_audit.length === 0 ? (
                <p className="p-5 text-sm text-[#806D63]">
                  No platform actions logged yet.
                </p>
              ) : (
                <ul className="divide-y divide-[#E9DED5]">
                  {data.recent_audit.map((row) => (
                    <li key={row.id} className="px-5 py-3 transition hover:bg-[#FFFCF7]">
                      <div className="flex flex-col gap-1 md:flex-row md:items-center md:justify-between">
                        <div>
                          <p className="text-sm font-semibold text-[#2B1A15]">
                            {row.summary}
                          </p>
                          <p className="text-xs text-[#806D63]">
                            {row.actor_email || "system"}
                            {row.restaurant_name
                              ? ` · ${row.restaurant_name}`
                              : ""}
                          </p>
                        </div>
                        <p className="text-xs font-medium text-[#806D63]">
                          {formatWhen(row.created_at)}
                        </p>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </FadeIn>
        </>
      ) : null}
    </div>
  );
}
