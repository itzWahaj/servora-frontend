"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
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
} from "lucide-react";
import { api } from "@/lib/api";
import {
  formatPkr,
  formatWhen,
  type PlatformOverview,
} from "@/lib/platform-types";
import { useRestaurant } from "@/lib/store";

type KpiCard = {
  label: string;
  value: string;
  hint: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  accent?: string;
};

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
    if (user?.isPlatformAdmin) void load();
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
          href: "/dashboard/platform/restaurants",
          icon: Building2,
        },
        {
          label: "Active orders",
          value: String(data.orders.active),
          hint: `${data.orders.last_24h} placed in last 24h — open restaurants`,
          href: "/dashboard/platform/restaurants?status=active",
          icon: ShoppingBag,
        },
        {
          label: "Revenue (24h)",
          value: formatPkr(data.orders.revenue_24h),
          hint: "Delivered orders only — open top restaurants",
          href: "/dashboard/platform/restaurants",
          icon: Wallet,
        },
        {
          label: "Customers",
          value: String(data.users.customers),
          hint: `${data.users.staff_memberships} staff · ${data.users.platform_admins} platform · ${data.users.total ?? data.users.customers + data.users.staff_memberships} total accounts`,
          href: "/dashboard/platform/restaurants",
          icon: Users,
        },
      ]
    : [];

  const health = data?.restaurants.health_score ?? null;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h2 className="text-2xl font-black tracking-tight text-[#3A2018]">
            Platform operations
          </h2>
          <p className="mt-1 text-sm text-[#806D63]">
            Live snapshot across all restaurant tenants. Click any KPI to drill
            in.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void load()}
            className="dashboard-btn inline-flex items-center gap-2 rounded-xl border border-[#E9DED5] bg-white px-3 py-2 text-sm font-semibold text-[#3A2018] hover:bg-[#F5EDE4]"
          >
            <RefreshCw className="h-4 w-4" />
            Refresh
          </button>
          <Link
            href="/dashboard/platform/restaurants?new=1"
            className="dashboard-btn inline-flex items-center gap-2 rounded-xl border border-[#E9DED5] bg-white px-3 py-2 text-sm font-semibold text-[#3A2018] hover:bg-[#F5EDE4]"
          >
            <Plus className="h-4 w-4" />
            New restaurant
          </Link>
          <Link
            href="/dashboard/platform/restaurants"
            className="dashboard-btn inline-flex items-center gap-2 rounded-xl bg-[#3A2018] px-3 py-2 text-sm font-bold text-white hover:bg-[#4A2A20]"
          >
            Manage restaurants
          </Link>
        </div>
      </div>

      {/* Status legend — Pause vs Disable */}
      <div className="grid gap-3 rounded-3xl border border-[#E9DED5] bg-[#FFFCF7] p-4 md:grid-cols-2">
        <div className="flex gap-3 rounded-2xl border border-[#E9DED5] bg-white p-4">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#D9362B]/10 text-[#D9362B]">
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
        <div className="flex gap-3 rounded-2xl border border-[#E9DED5] bg-white p-4">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#806D63]/15 text-[#806D63]">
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

      {error ? (
        <p className="rounded-xl border border-[#D9362B]/25 bg-[#D9362B]/10 px-3 py-2 text-sm text-[#D9362B]">
          {error}
        </p>
      ) : null}

      {loading && !data ? (
        <div className="rounded-3xl border border-[#E9DED5] bg-white p-8 text-sm text-[#806D63]">
          Loading ops snapshot…
        </div>
      ) : null}

      {data ? (
        <>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
            <Link
              href={
                data.restaurants.paused || data.restaurants.disabled
                  ? "/dashboard/platform/restaurants?status=paused"
                  : "/dashboard/platform/restaurants?status=active"
              }
              className="rounded-3xl border border-[#E9DED5] bg-white p-5 shadow-[0_8px_24px_rgba(58,32,24,0.04)] transition hover:border-[#D9A51C]/50 hover:shadow-[0_12px_28px_rgba(58,32,24,0.08)]"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-[11px] font-semibold tracking-wider text-[#806D63] uppercase">
                    Tenant health
                  </p>
                  <p className="mt-2 text-2xl font-black text-[#2B1A15]">
                    {health ?? "—"}%
                  </p>
                  <p className="mt-1 text-xs text-[#806D63]">
                    {data.restaurants.healthy ?? 0} live ·{" "}
                    {data.restaurants.paused} paused ·{" "}
                    {data.restaurants.disabled} disabled
                  </p>
                </div>
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#F5EDE4] text-[#3A2018]">
                  <HeartPulse className="h-5 w-5" />
                </div>
              </div>
            </Link>

            {cards.map((card) => {
              const Icon = card.icon;
              return (
                <Link
                  key={card.label}
                  href={card.href}
                  className="rounded-3xl border border-[#E9DED5] bg-white p-5 shadow-[0_8px_24px_rgba(58,32,24,0.04)] transition hover:border-[#D9A51C]/50 hover:shadow-[0_12px_28px_rgba(58,32,24,0.08)]"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-[11px] font-semibold tracking-wider text-[#806D63] uppercase">
                        {card.label}
                      </p>
                      <p className="mt-2 text-2xl font-black text-[#2B1A15]">
                        {card.value}
                      </p>
                      <p className="mt-1 text-xs text-[#806D63]">{card.hint}</p>
                    </div>
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#F5EDE4] text-[#3A2018]">
                      <Icon className="h-5 w-5" />
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>

          {/* Quick actions + system */}
          <div className="grid gap-4 lg:grid-cols-3">
            <section className="rounded-3xl border border-[#E9DED5] bg-white lg:col-span-1">
              <div className="border-b border-[#E9DED5] px-5 py-3 text-xs font-semibold tracking-wider text-[#806D63] uppercase">
                Quick actions
              </div>
              <div className="space-y-2 p-4">
                <Link
                  href="/dashboard/platform/restaurants?new=1"
                  className="flex items-center gap-3 rounded-xl border border-[#E9DED5] px-3 py-2.5 text-sm font-semibold text-[#2B1A15] transition hover:bg-[#F5EDE4]"
                >
                  <Plus className="h-4 w-4 text-[#D9A51C]" />
                  Provision restaurant
                </Link>
                <Link
                  href="/dashboard/platform/restaurants?status=paused"
                  className="flex items-center gap-3 rounded-xl border border-[#E9DED5] px-3 py-2.5 text-sm font-semibold text-[#2B1A15] transition hover:bg-[#F5EDE4]"
                >
                  <AlertTriangle className="h-4 w-4 text-[#D9362B]" />
                  Review paused tenants
                </Link>
                <Link
                  href="/dashboard/platform/audit"
                  className="flex items-center gap-3 rounded-xl border border-[#E9DED5] px-3 py-2.5 text-sm font-semibold text-[#2B1A15] transition hover:bg-[#F5EDE4]"
                >
                  <ScrollText className="h-4 w-4 text-[#3A2018]" />
                  Open audit trail
                </Link>
                <div className="rounded-xl border border-dashed border-[#E9DED5] px-3 py-2.5 text-xs text-[#806D63]">
                  API:{" "}
                  <span
                    className={
                      apiOk ? "font-bold text-[#4D8A35]" : "font-bold text-[#D9362B]"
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

            <section className="rounded-3xl border border-[#E9DED5] bg-white lg:col-span-1">
              <div className="flex items-center gap-2 border-b border-[#E9DED5] px-5 py-3">
                <AlertTriangle className="h-4 w-4 text-[#D9A51C]" />
                <h3 className="text-xs font-semibold tracking-wider text-[#806D63] uppercase">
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
                          href={`/dashboard/platform/restaurants/${r.id}`}
                          className="font-semibold text-[#2B1A15] hover:text-[#D9A51C]"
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
                          <span className="rounded-full bg-[#D9362B]/10 px-2 py-1 text-[#D9362B]">
                            Orders paused
                          </span>
                        ) : null}
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section className="rounded-3xl border border-[#E9DED5] bg-white lg:col-span-1">
              <div className="flex items-center gap-2 border-b border-[#E9DED5] px-5 py-3">
                <Activity className="h-4 w-4 text-[#4D8A35]" />
                <h3 className="text-xs font-semibold tracking-wider text-[#806D63] uppercase">
                  Top restaurants (7d)
                </h3>
              </div>
              {data.top_restaurants_7d.length === 0 ? (
                <p className="p-5 text-sm text-[#806D63]">No recent order volume.</p>
              ) : (
                <ul className="divide-y divide-[#E9DED5]">
                  {data.top_restaurants_7d.map((r) => (
                    <li
                      key={r.id}
                      className="flex items-center justify-between gap-3 px-5 py-3"
                    >
                      <Link
                        href={`/dashboard/platform/restaurants/${r.id}`}
                        className="font-semibold text-[#2B1A15] hover:text-[#D9A51C]"
                      >
                        {r.name}
                      </Link>
                      <span className="text-sm font-bold text-[#3A2018]">
                        {r.order_count} orders
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>

          <section className="rounded-3xl border border-[#E9DED5] bg-white">
            <div className="flex items-center justify-between border-b border-[#E9DED5] px-5 py-3">
              <h3 className="text-xs font-semibold tracking-wider text-[#806D63] uppercase">
                Recent audit
              </h3>
              <Link
                href="/dashboard/platform/audit"
                className="text-xs font-bold text-[#3A2018] hover:text-[#D9A51C]"
              >
                View all
              </Link>
            </div>
            {data.recent_audit.length === 0 ? (
              <p className="p-5 text-sm text-[#806D63]">
                No platform actions logged yet.
              </p>
            ) : (
              <ul className="divide-y divide-[#E9DED5]">
                {data.recent_audit.map((row) => (
                  <li key={row.id} className="px-5 py-3">
                    <div className="flex flex-col gap-1 md:flex-row md:items-center md:justify-between">
                      <div>
                        <p className="text-sm font-semibold text-[#2B1A15]">
                          {row.summary}
                        </p>
                        <p className="text-xs text-[#806D63]">
                          {row.actor_email || "system"}
                          {row.restaurant_name ? ` · ${row.restaurant_name}` : ""}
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
        </>
      ) : null}
    </div>
  );
}
