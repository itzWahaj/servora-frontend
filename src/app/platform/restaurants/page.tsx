"use client";

import React, { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  Building2,
  ChevronRight,
  ExternalLink,
  PauseCircle,
  PlayCircle,
  Plus,
  Power,
  PowerOff,
  RefreshCw,
  Search,
} from "lucide-react";
import { NewRestaurantModal } from "@/components/platform/NewRestaurantModal";
import { StyledSelect } from "@/components/ui/styled-select";
import { api } from "@/lib/api";
import { mediaUrl } from "@/lib/mediaUrl";
import {
  formatPkr,
  type PlatformRestaurant,
} from "@/lib/platform-types";
import { useRestaurant } from "@/lib/store";
import { cn } from "@/lib/utils";

const emptyForm = {
  name: "",
  slug: "",
  address: "",
  phone: "",
  owner_email: "",
  owner_password: "",
  owner_full_name: "",
};

const STATUS_OPTIONS = [
  { value: "all", label: "All statuses" },
  { value: "active", label: "Active" },
  { value: "paused", label: "Orders paused" },
  { value: "disabled", label: "Disabled" },
];

function PlatformRestaurantsPageInner() {
  const { user } = useRestaurant();
  const searchParams = useSearchParams();
  const [rows, setRows] = useState<PlatformRestaurant[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const statusParam = searchParams.get("status");
  const urlStatus =
    statusParam && ["active", "paused", "disabled"].includes(statusParam)
      ? statusParam
      : null;
  const wantNew = searchParams.get("new") === "1";

  const [q, setQ] = useState("");
  const [status, setStatus] = useState(urlStatus ?? "all");
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [formError, setFormError] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(wantNew);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [prevUrlStatus, setPrevUrlStatus] = useState(urlStatus);
  const [prevWantNew, setPrevWantNew] = useState(wantNew);

  if (urlStatus !== prevUrlStatus) {
    setPrevUrlStatus(urlStatus);
    if (urlStatus) setStatus(urlStatus);
  }
  if (wantNew !== prevWantNew) {
    setPrevWantNew(wantNew);
    if (wantNew) setShowForm(true);
  }

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await api.listPlatformRestaurants({
        q: q.trim() || undefined,
        status: status === "all" ? undefined : status,
      });
      setRows(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load restaurants");
      setRows([]);
    } finally {
      setLoading(false);
    }
  }, [q, status]);

  useEffect(() => {
    if (!user?.isPlatformAdmin) return;
    const id = window.setTimeout(() => {
      void load();
    }, 0);
    return () => window.clearTimeout(id);
  }, [user?.isPlatformAdmin, load]);

  const closeModal = useCallback(() => {
    if (creating) return;
    setShowForm(false);
    setFormError(null);
  }, [creating]);

  const onCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setCreating(true);
    try {
      await api.createPlatformRestaurant({
        name: form.name.trim(),
        slug: form.slug.trim() || undefined,
        address: form.address.trim(),
        phone: form.phone.trim(),
        owner_email: form.owner_email.trim(),
        owner_password: form.owner_password,
        owner_full_name: form.owner_full_name.trim() || undefined,
      });
      setForm(emptyForm);
      setShowForm(false);
      await load();
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : "Could not create restaurant"
      );
    } finally {
      setCreating(false);
    }
  };

  const runAction = async (
    id: number,
    action: "enable" | "disable" | "pause" | "resume"
  ) => {
    setBusyId(id);
    setError(null);
    try {
      if (action === "enable") await api.enablePlatformRestaurant(id);
      if (action === "disable") await api.disablePlatformRestaurant(id);
      if (action === "pause") await api.pausePlatformRestaurantOrders(id);
      if (action === "resume") await api.resumePlatformRestaurantOrders(id);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Action failed");
    } finally {
      setBusyId(null);
    }
  };

  if (!user?.isPlatformAdmin) {
    return (
      <div className="rounded-2xl border border-[#E9DED5] bg-white p-8 text-sm text-[#806D63]">
        Platform admin access required.
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h2 className="text-2xl font-black tracking-tight text-[#3A2018]">
            Restaurants
          </h2>
          <p className="mt-1 text-sm text-[#806D63]">
            <strong className="text-[#3A2018]">Pause</strong> stops new orders
            only. <strong className="text-[#3A2018]">Disable</strong> suspends
            the whole tenant.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => void load()}
            className="dashboard-btn inline-flex items-center gap-2 rounded-xl border border-[#E9DED5] bg-white px-3 py-2 text-sm font-semibold text-[#3A2018] hover:bg-[#F5EDE4]"
          >
            <RefreshCw className="h-4 w-4" />
            Refresh
          </button>
          <button
            type="button"
            onClick={() => {
              setFormError(null);
              setShowForm(true);
            }}
            className="dashboard-btn inline-flex items-center gap-2 rounded-xl bg-[#3A2018] px-3 py-2 text-sm font-bold text-white hover:bg-[#4A2A20]"
          >
            <Plus className="h-4 w-4" />
            New restaurant
          </button>
        </div>
      </div>

      <div className="flex flex-col gap-3 rounded-3xl border border-[#E9DED5] bg-white p-4 md:flex-row md:items-center">
        <div className="relative flex-1">
          <Search className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#806D63]" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search name, slug, address…"
            className="w-full rounded-xl border border-[#E9DED5] bg-[#FFFCF7] py-2.5 pr-3 pl-10 text-sm font-medium text-[#2B1A15] focus:border-[#D9A51C] focus:outline-none"
          />
        </div>
        <StyledSelect
          aria-label="Filter by status"
          value={status}
          onChange={setStatus}
          options={STATUS_OPTIONS}
          className="w-full md:w-auto"
        />
      </div>

      <NewRestaurantModal
        open={showForm}
        form={form}
        formError={formError}
        creating={creating}
        onClose={closeModal}
        onChange={setForm}
        onSubmit={onCreate}
      />

      {error ? (
        <p className="rounded-xl border border-[#D9362B]/25 bg-[#D9362B]/10 px-3 py-2 text-sm text-[#D9362B]">
          {error}
        </p>
      ) : null}

      <div className="space-y-3">
        <div className="px-1 text-xs font-semibold tracking-wider text-[#806D63] uppercase">
          Tenants ({rows.length})
        </div>
        {loading ? (
          <div className="rounded-3xl border border-[#E9DED5] bg-white p-8 text-sm text-[#806D63]">
            Loading…
          </div>
        ) : rows.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-[#E9DED5] bg-white p-8 text-sm text-[#806D63]">
            No restaurants found.
          </div>
        ) : (
          <ul className="grid gap-3">
            {rows.map((r) => {
              const logo = mediaUrl(r.logo_url || "");
              return (
                <li key={r.id}>
                  <div
                    className={cn(
                      "group relative overflow-hidden rounded-3xl border bg-white shadow-sm transition-all duration-200",
                      "hover:-translate-y-0.5 hover:border-[#D9A51C]/45 hover:shadow-[0_12px_28px_rgba(58,32,24,0.08)]",
                      r.is_active
                        ? "border-[#E9DED5]"
                        : "border-[#806D63]/25 opacity-90"
                    )}
                  >
                    <Link
                      href={`/platform/restaurants/${r.id}`}
                      aria-label={`Open ${r.name}`}
                      className="absolute inset-0 z-[1]"
                    />
                    <div
                      className="pointer-events-none absolute inset-y-0 left-0 z-[2] w-1 bg-[#D9A51C] opacity-0 transition-opacity duration-200 group-hover:opacity-100"
                      aria-hidden
                    />

                    <div className="pointer-events-none relative z-[2] flex flex-col gap-4 p-4 sm:p-5 lg:flex-row lg:items-center lg:justify-between">
                      <div className="flex min-w-0 items-start gap-3.5">
                        <div className="relative flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-[#E9DED5] bg-[#F5EDE4] text-[#3A2018] shadow-inner">
                          {logo ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={logo}
                              alt=""
                              className="h-full w-full object-contain p-1"
                            />
                          ) : (
                            <Building2 className="h-5 w-5" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="truncate text-base font-black tracking-tight text-[#2B1A15] transition-colors group-hover:text-[#3A2018]">
                              {r.name}
                            </p>
                            <ChevronRight className="h-4 w-4 shrink-0 text-[#D9A51C] opacity-0 transition-all duration-200 group-hover:translate-x-0.5 group-hover:opacity-100" />
                          </div>
                          <p className="mt-0.5 truncate text-xs text-[#806D63]">
                            #{r.id} · {r.slug}
                            {r.address ? ` · ${r.address}` : ""}
                          </p>
                          <p className="mt-1 truncate text-xs text-[#806D63]">
                            Owners:{" "}
                            {(r.owners || []).map((o) => o.email).join(", ") ||
                              "—"}
                          </p>
                          {r.slug ? (
                            <a
                              href={`/${encodeURIComponent(r.slug)}`}
                              target="_blank"
                              rel="noreferrer"
                              onClick={(e) => e.stopPropagation()}
                              className="pointer-events-auto mt-2 inline-flex items-center gap-1 text-[11px] font-bold text-[#D9A51C] hover:underline"
                            >
                              <ExternalLink className="h-3 w-3" />
                              Landing page
                            </a>
                          ) : null}
                          {r.stats ? (
                            <div className="mt-2 flex flex-wrap gap-1.5">
                              {[
                                `${r.stats.active_orders} active`,
                                `${r.stats.total_orders} orders`,
                                formatPkr(r.stats.revenue),
                                `${r.stats.menu_items} items`,
                              ].map((chip) => (
                                <span
                                  key={chip}
                                  className="rounded-lg bg-[#F5EDE4] px-2 py-0.5 text-[11px] font-semibold text-[#3A2018]"
                                >
                                  {chip}
                                </span>
                              ))}
                            </div>
                          ) : null}
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 lg:justify-end">
                        <span
                          className={cn(
                            "rounded-full px-2.5 py-1 text-xs font-semibold",
                            r.is_accepting_orders
                              ? "bg-[#4D8A35]/15 text-[#4D8A35]"
                              : "bg-[#D9362B]/10 text-[#D9362B]"
                          )}
                        >
                          {r.is_accepting_orders ? "Accepting" : "Paused"}
                        </span>
                        <span
                          className={cn(
                            "rounded-full px-2.5 py-1 text-xs font-semibold",
                            r.is_active
                              ? "bg-[#3A2018]/10 text-[#3A2018]"
                              : "bg-[#806D63]/15 text-[#806D63]"
                          )}
                        >
                          {r.is_active ? "Active" : "Disabled"}
                        </span>

                        {r.is_accepting_orders ? (
                          <button
                            type="button"
                            disabled={busyId === r.id || !r.is_active}
                            onClick={(e) => {
                              e.preventDefault();
                              e.stopPropagation();
                              void runAction(r.id, "pause");
                            }}
                            className="dashboard-btn pointer-events-auto inline-flex items-center gap-1 rounded-xl border border-[#E9DED5] bg-[#FFFCF7] px-2.5 py-1.5 text-xs font-semibold text-[#3A2018] hover:border-[#D9A51C]/40 hover:bg-[#F5EDE4]"
                            title="Stop new customer orders — staff can still work"
                          >
                            <PauseCircle className="h-3.5 w-3.5" />
                            Pause orders
                          </button>
                        ) : (
                          <button
                            type="button"
                            disabled={busyId === r.id || !r.is_active}
                            onClick={(e) => {
                              e.preventDefault();
                              e.stopPropagation();
                              void runAction(r.id, "resume");
                            }}
                            className="dashboard-btn pointer-events-auto inline-flex items-center gap-1 rounded-xl border border-[#E9DED5] bg-[#FFFCF7] px-2.5 py-1.5 text-xs font-semibold text-[#3A2018] hover:border-[#D9A51C]/40 hover:bg-[#F5EDE4]"
                            title="Allow customers to place orders again"
                          >
                            <PlayCircle className="h-3.5 w-3.5" />
                            Resume orders
                          </button>
                        )}
                        {r.is_active ? (
                          <button
                            type="button"
                            disabled={busyId === r.id}
                            onClick={(e) => {
                              e.preventDefault();
                              e.stopPropagation();
                              if (
                                window.confirm(
                                  `Disable "${r.name}"?\n\nThis suspends the tenant (not just orders). Staff should treat it as offline.`
                                )
                              ) {
                                void runAction(r.id, "disable");
                              }
                            }}
                            className="dashboard-btn pointer-events-auto inline-flex items-center gap-1 rounded-xl border border-[#E9DED5] bg-[#FFFCF7] px-2.5 py-1.5 text-xs font-semibold text-[#806D63] hover:bg-[#F5EDE4]"
                            title="Suspend the whole restaurant tenant"
                          >
                            <PowerOff className="h-3.5 w-3.5" />
                            Disable tenant
                          </button>
                        ) : (
                          <button
                            type="button"
                            disabled={busyId === r.id}
                            onClick={(e) => {
                              e.preventDefault();
                              e.stopPropagation();
                              void runAction(r.id, "enable");
                            }}
                            className="dashboard-btn pointer-events-auto inline-flex items-center gap-1 rounded-xl border border-[#4D8A35]/40 bg-white px-2.5 py-1.5 text-xs font-semibold text-[#4D8A35] hover:bg-[#4D8A35]/10"
                            title="Reactivate the restaurant tenant"
                          >
                            <Power className="h-3.5 w-3.5" />
                            Enable tenant
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}

export default function PlatformRestaurantsPage() {
  return (
    <Suspense
      fallback={
        <div className="rounded-3xl border border-[#E9DED5] bg-white p-8 text-sm text-[#806D63]">
          Loading restaurants…
        </div>
      }
    >
      <PlatformRestaurantsPageInner />
    </Suspense>
  );
}
