"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Plus, RefreshCw } from "lucide-react";
import { api } from "@/lib/api";
import type { RestaurantTable } from "@/types";
import { useRestaurant } from "@/lib/store";

export default function TablesPage() {
  const { user } = useRestaurant();
  const [tables, setTables] = useState<RestaurantTable[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [label, setLabel] = useState("");
  const [saving, setSaving] = useState(false);

  const canManage =
    user?.role === "owner" || user?.role === "admin" || user?.isPlatformAdmin;

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = (await api.listTables()) as RestaurantTable[];
      setTables(Array.isArray(data) ? data : []);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load tables");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!canManage) return;
    let cancelled = false;
    void (async () => {
      try {
        const data = (await api.listTables()) as RestaurantTable[];
        if (cancelled) return;
        setTables(Array.isArray(data) ? data : []);
        setError("");
      } catch (e) {
        if (!cancelled)
          setError(e instanceof Error ? e.message : "Failed to load tables");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [canManage]);

  const add = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!label.trim()) return;
    setSaving(true);
    setError("");
    try {
      await api.createTable({
        label: label.trim(),
        sort_order: tables.length,
      });
      setLabel("");
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not add table");
    } finally {
      setSaving(false);
    }
  };

  const rename = async (t: RestaurantTable, next: string) => {
    const trimmed = next.trim();
    if (!trimmed || trimmed === t.label) return;
    try {
      await api.updateTable(t.id, { label: trimmed });
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Rename failed");
    }
  };

  const toggle = async (t: RestaurantTable) => {
    try {
      await api.updateTable(t.id, { is_active: !t.is_active });
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Update failed");
    }
  };

  const remove = async (t: RestaurantTable) => {
    try {
      await api.deleteTable(t.id);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Disable failed");
    }
  };

  if (!canManage) {
    return (
      <div className="p-8 text-sm text-[#806D63]">
        Only owners and admins can manage tables.
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl space-y-8 p-6 md:p-8">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#2B1A15]">
            Tables
          </h1>
          <p className="mt-1 text-sm text-[#806D63]">
            Labels for dine-in (T1, Patio 2…). Waiters can skip table when
            placing.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void load()}
          className="inline-flex items-center gap-2 rounded-xl border border-[#E9DED5] bg-white px-3 py-2 text-xs font-semibold text-[#3A2018]"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Refresh
        </button>
      </div>

      <form
        onSubmit={add}
        className="flex flex-col gap-3 rounded-2xl border border-[#E9DED5] bg-white p-5 shadow-sm sm:flex-row sm:items-end"
      >
        <label className="block flex-1 text-xs font-semibold text-[#806D63]">
          New table label
          <input
            className="mt-1 w-full rounded-xl border border-[#E9DED5] px-3 py-2 text-sm text-[#2B1A15]"
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            placeholder="T1"
          />
        </label>
        <button
          type="submit"
          disabled={saving || !label.trim()}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#3A2018] px-4 py-2.5 text-sm font-bold text-white disabled:opacity-60"
        >
          <Plus className="h-4 w-4" />
          Add
        </button>
      </form>

      {error ? (
        <p className="text-sm font-medium text-[#D9362B]">{error}</p>
      ) : null}

      <div className="overflow-hidden rounded-2xl border border-[#E9DED5] bg-white shadow-sm">
        {loading ? (
          <p className="p-5 text-sm text-[#806D63]">Loading…</p>
        ) : tables.length === 0 ? (
          <p className="p-5 text-sm text-[#806D63]">
            No tables yet. Add T1–T20 or skip tables at the POS.
          </p>
        ) : (
          <ul className="divide-y divide-[#E9DED5]">
            {tables.map((t) => (
              <li
                key={t.id}
                className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <input
                  className="max-w-[160px] rounded-lg border border-[#E9DED5] px-2.5 py-1.5 text-sm font-bold text-[#2B1A15]"
                  defaultValue={t.label}
                  onBlur={(e) => void rename(t, e.target.value)}
                />
                <div className="flex items-center gap-2">
                  <span
                    className={`rounded-lg px-2 py-1 text-[10px] font-bold ${
                      t.is_active
                        ? "bg-[#4D8A35]/15 text-[#4D8A35]"
                        : "bg-[#D9362B]/10 text-[#D9362B]"
                    }`}
                  >
                    {t.is_active ? "Active" : "Disabled"}
                  </span>
                  <button
                    type="button"
                    onClick={() => void toggle(t)}
                    className="rounded-lg border border-[#E9DED5] px-2.5 py-1.5 text-xs font-semibold"
                  >
                    {t.is_active ? "Disable" : "Enable"}
                  </button>
                  {t.is_active ? (
                    <button
                      type="button"
                      onClick={() => void remove(t)}
                      className="rounded-lg border border-[#E9DED5] px-2.5 py-1.5 text-xs font-semibold text-[#D9362B]"
                    >
                      Remove
                    </button>
                  ) : null}
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
