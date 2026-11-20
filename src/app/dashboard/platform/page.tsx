"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Building2, Plus, RefreshCw } from "lucide-react";
import { api } from "@/lib/api";
import { useRestaurant } from "@/lib/store";

type PlatformRestaurant = {
  id: number;
  name: string;
  slug: string;
  address: string;
  phone: string;
  is_active: boolean;
  is_accepting_orders: boolean;
  owners?: { id: number; email: string; role: string }[];
};

const emptyForm = {
  name: "",
  slug: "",
  address: "",
  phone: "",
  owner_email: "",
  owner_password: "",
  owner_full_name: "",
};

export default function PlatformPage() {
  const { user } = useRestaurant();
  const [rows, setRows] = useState<PlatformRestaurant[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [formError, setFormError] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await api.listPlatformRestaurants();
      setRows(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load restaurants");
      setRows([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (user?.isPlatformAdmin) void load();
  }, [user?.isPlatformAdmin, load]);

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
            Platform restaurants
          </h2>
          <p className="mt-1 text-sm text-[#806D63]">
            Create tenant accounts. Each restaurant gets its own owner, menu,
            orders, and customers.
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
            onClick={() => setShowForm((v) => !v)}
            className="dashboard-btn inline-flex items-center gap-2 rounded-xl bg-[#3A2018] px-3 py-2 text-sm font-bold text-white hover:bg-[#4A2A20]"
          >
            <Plus className="h-4 w-4" />
            New restaurant
          </button>
        </div>
      </div>

      {showForm ? (
        <form
          onSubmit={onCreate}
          className="space-y-4 rounded-3xl border border-[#E9DED5] bg-white p-6"
        >
          <h3 className="text-sm font-bold tracking-wide text-[#3A2018] uppercase">
            Provision restaurant + owner
          </h3>
          <div className="grid gap-3 md:grid-cols-2">
            {(
              [
                ["name", "Restaurant name", "Bistro Example"],
                ["slug", "Slug (optional)", "bistro-example"],
                ["address", "Address", "City, area"],
                ["phone", "Phone", "03xxxxxxxxx"],
                ["owner_full_name", "Owner full name", "Jane Owner"],
                ["owner_email", "Owner email", "owner@bistro.com"],
                ["owner_password", "Owner password", "••••••••"],
              ] as const
            ).map(([key, label, placeholder]) => (
              <label key={key} className="block text-xs font-semibold text-[#806D63]">
                {label}
                <input
                  required={key !== "slug"}
                  type={key === "owner_password" ? "password" : key === "owner_email" ? "email" : "text"}
                  value={form[key]}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, [key]: e.target.value }))
                  }
                  placeholder={placeholder}
                  className="mt-1 w-full rounded-xl border border-[#E9DED5] bg-[#FFFCF7] px-3 py-2.5 text-sm font-medium text-[#2B1A15] focus:border-[#D9A51C] focus:outline-none"
                />
              </label>
            ))}
          </div>
          {formError ? (
            <p className="rounded-xl border border-[#D9362B]/25 bg-[#D9362B]/10 px-3 py-2 text-xs font-medium text-[#D9362B]">
              {formError}
            </p>
          ) : null}
          <button
            type="submit"
            disabled={creating}
            className="dashboard-btn rounded-xl bg-[#3A2018] px-4 py-2.5 text-sm font-bold text-white disabled:opacity-60"
          >
            {creating ? "Creating…" : "Create restaurant"}
          </button>
        </form>
      ) : null}

      {error ? (
        <p className="rounded-xl border border-[#D9362B]/25 bg-[#D9362B]/10 px-3 py-2 text-sm text-[#D9362B]">
          {error}
        </p>
      ) : null}

      <div className="overflow-hidden rounded-3xl border border-[#E9DED5] bg-white">
        <div className="border-b border-[#E9DED5] px-5 py-3 text-xs font-semibold tracking-wider text-[#806D63] uppercase">
          Tenants ({rows.length})
        </div>
        {loading ? (
          <div className="p-8 text-sm text-[#806D63]">Loading…</div>
        ) : rows.length === 0 ? (
          <div className="p-8 text-sm text-[#806D63]">No restaurants yet.</div>
        ) : (
          <ul className="divide-y divide-[#E9DED5]">
            {rows.map((r) => (
              <li
                key={r.id}
                className="flex flex-col gap-2 px-5 py-4 md:flex-row md:items-center md:justify-between"
              >
                <div className="flex items-start gap-3">
                  <div className="mt-0.5 flex h-10 w-10 items-center justify-center rounded-xl bg-[#F5EDE4] text-[#3A2018]">
                    <Building2 className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="font-bold text-[#2B1A15]">{r.name}</p>
                    <p className="text-xs text-[#806D63]">
                      #{r.id} · {r.slug}
                      {r.address ? ` · ${r.address}` : ""}
                    </p>
                    <p className="mt-1 text-xs text-[#806D63]">
                      Owners:{" "}
                      {(r.owners || []).map((o) => o.email).join(", ") || "—"}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2 text-xs font-semibold">
                  <span
                    className={`rounded-full px-2.5 py-1 ${
                      r.is_accepting_orders
                        ? "bg-[#4D8A35]/15 text-[#4D8A35]"
                        : "bg-[#D9362B]/10 text-[#D9362B]"
                    }`}
                  >
                    {r.is_accepting_orders ? "Accepting orders" : "Paused"}
                  </span>
                  <span
                    className={`rounded-full px-2.5 py-1 ${
                      r.is_active
                        ? "bg-[#3A2018]/10 text-[#3A2018]"
                        : "bg-[#806D63]/15 text-[#806D63]"
                    }`}
                  >
                    {r.is_active ? "Active" : "Inactive"}
                  </span>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
