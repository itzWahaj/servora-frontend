"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Filter, RefreshCw, ScrollText } from "lucide-react";
import { PlatformAuditList } from "@/components/platform/PlatformAuditList";
import { StyledSelect } from "@/components/ui/styled-select";
import { api } from "@/lib/api";
import { type PlatformAuditEvent } from "@/lib/platform-types";
import { useRestaurant } from "@/lib/store";

const ACTION_OPTIONS = [
  { value: "", label: "All actions" },
  { value: "restaurant_created", label: "Restaurant created" },
  { value: "restaurant_updated", label: "Restaurant updated" },
  { value: "restaurant_enabled", label: "Restaurant enabled" },
  { value: "restaurant_disabled", label: "Restaurant disabled" },
  { value: "orders_paused", label: "Orders paused" },
  { value: "orders_resumed", label: "Orders resumed" },
  { value: "owner_assigned", label: "Owner assigned" },
  { value: "owner_password_reset", label: "Owner password reset" },
];

export default function PlatformAuditPage() {
  const { user } = useRestaurant();
  const [rows, setRows] = useState<PlatformAuditEvent[]>([]);
  const [count, setCount] = useState(0);
  const [action, setAction] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = (await api.getPlatformAudit({
        action: action || undefined,
        limit: 200,
      })) as { count: number; results: PlatformAuditEvent[] };
      setCount(data.count || 0);
      setRows(Array.isArray(data.results) ? data.results : []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load audit log");
      setRows([]);
      setCount(0);
    } finally {
      setLoading(false);
    }
  }, [action]);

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

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h2 className="text-2xl font-black tracking-tight text-[#3A2018]">
            Audit log
          </h2>
          <p className="mt-1 text-sm text-[#806D63]">
            Immutable history of platform-admin actions across all tenants.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void load()}
          className="dashboard-btn inline-flex items-center gap-2 rounded-xl border border-[#E9DED5] bg-white px-3 py-2 text-sm font-semibold text-[#3A2018] hover:bg-[#F5EDE4]"
        >
          <RefreshCw className="h-4 w-4" />
          Refresh
        </button>
      </div>

      <div className="flex flex-col gap-3 rounded-3xl border border-[#E9DED5] bg-white p-4 md:flex-row md:items-center">
        <div className="flex items-center gap-2 text-xs font-semibold tracking-wider text-[#806D63] uppercase">
          <Filter className="h-4 w-4" />
          Filter
        </div>
        <StyledSelect
          aria-label="Filter audit actions"
          value={action}
          onChange={setAction}
          options={ACTION_OPTIONS}
          className="w-full md:w-72"
        />
        <p className="text-xs text-[#806D63] md:ml-auto">
          Showing {rows.length} of {count} events
        </p>
      </div>

      {error ? (
        <p className="rounded-xl border border-[#D9362B]/25 bg-[#D9362B]/10 px-3 py-2 text-sm text-[#D9362B]">
          {error}
        </p>
      ) : null}

      <div className="overflow-hidden rounded-3xl border border-[#E9DED5] bg-white">
        <div className="flex items-center gap-2 border-b border-[#E9DED5] px-5 py-3">
          <ScrollText className="h-4 w-4 text-[#3A2018]" />
          <h3 className="text-xs font-semibold tracking-wider text-[#806D63] uppercase">
            Events
          </h3>
        </div>
        {loading ? (
          <div className="p-8 text-sm text-[#806D63]">Loading…</div>
        ) : (
          <PlatformAuditList
            events={rows}
            emptyMessage="No audit events found."
          />
        )}
      </div>
    </div>
  );
}
