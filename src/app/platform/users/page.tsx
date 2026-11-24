"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  RefreshCw,
  Search,
  UserPlus,
  Users,
} from "lucide-react";
import { api } from "@/lib/api";
import { useRestaurant } from "@/lib/store";

type PlatformMembership = {
  id: number;
  restaurant_id: number;
  restaurant_name: string;
  restaurant_slug: string;
  role: string;
  is_active: boolean;
};

type PlatformUser = {
  id: number;
  email: string;
  phone?: string;
  role: string;
  is_active: boolean;
  is_platform_admin: boolean;
  full_name: string;
  staff_role?: string | null;
  memberships: PlatformMembership[];
};

type RestaurantOption = { id: number; name: string };

const ROLE_OPTIONS = [
  { value: "owner", label: "Owner" },
  { value: "admin", label: "Admin" },
  { value: "kitchen", label: "Kitchen" },
  { value: "waiter", label: "Waiter" },
  { value: "delivery", label: "Delivery" },
] as const;

export default function PlatformUsersPage() {
  const { user } = useRestaurant();
  const [users, setUsers] = useState<PlatformUser[]>([]);
  const [restaurants, setRestaurants] = useState<RestaurantOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [q, setQ] = useState("");
  const [scope, setScope] = useState("staff");
  const [roleFilter, setRoleFilter] = useState("");
  const [restaurantFilter, setRestaurantFilter] = useState("");

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [restaurantId, setRestaurantId] = useState("");
  const [membershipRole, setMembershipRole] = useState("kitchen");
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setError("");
    try {
      const [userRes, restRes] = await Promise.all([
        api.listPlatformUsers({
          q: q.trim() || undefined,
          scope,
          role: roleFilter || undefined,
          restaurant: restaurantFilter || undefined,
          limit: 200,
        }) as Promise<{ results?: PlatformUser[] }>,
        api.listPlatformRestaurants() as Promise<
          | RestaurantOption[]
          | { results?: Array<{ id: number; name: string }> }
        >,
      ]);
      setUsers(Array.isArray(userRes?.results) ? userRes.results : []);
      const list = Array.isArray(restRes)
        ? restRes
        : Array.isArray(restRes?.results)
          ? restRes.results
          : [];
      setRestaurants(
        list.map((r) => ({ id: Number(r.id), name: String(r.name) }))
      );
      if (!restaurantId && list[0]) {
        setRestaurantId(String(list[0].id));
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load users");
    } finally {
      setLoading(false);
    }
  }, [q, scope, roleFilter, restaurantFilter, restaurantId]);

  useEffect(() => {
    if (!user?.isPlatformAdmin) return;
    let cancelled = false;
    void (async () => {
      try {
        const [userRes, restRes] = await Promise.all([
          api.listPlatformUsers({
            limit: 200,
            scope: "staff",
          }) as Promise<{ results?: PlatformUser[] }>,
          api.listPlatformRestaurants() as Promise<
            | RestaurantOption[]
            | { results?: Array<{ id: number; name: string }> }
          >,
        ]);
        if (cancelled) return;
        setUsers(Array.isArray(userRes?.results) ? userRes.results : []);
        const list = Array.isArray(restRes)
          ? restRes
          : Array.isArray(restRes?.results)
            ? restRes.results
            : [];
        setRestaurants(
          list.map((r) => ({ id: Number(r.id), name: String(r.name) }))
        );
        if (list[0]) setRestaurantId(String(list[0].id));
        setError("");
      } catch (e) {
        if (!cancelled)
          setError(e instanceof Error ? e.message : "Failed to load users");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [user?.isPlatformAdmin]);

  const invite = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!restaurantId) return;
    setSaving(true);
    setError("");
    try {
      await api.invitePlatformUser({
        email: email.trim(),
        password: password || undefined,
        full_name: fullName.trim() || undefined,
        restaurant_id: Number(restaurantId),
        membership_role: membershipRole,
      });
      setEmail("");
      setPassword("");
      setFullName("");
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Invite failed");
    } finally {
      setSaving(false);
    }
  };

  const filteredHint = useMemo(() => {
    if (loading) return "Loading…";
    return `${users.length} user${users.length === 1 ? "" : "s"}`;
  }, [loading, users.length]);

  if (!user?.isPlatformAdmin) {
    return (
      <div className="p-8 text-sm text-[#806D63]">Platform admins only.</div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl space-y-8 p-6 md:p-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#3A2018] text-[#D9A51C]">
            <Users className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-[#2B1A15]">
              Users
            </h1>
            <p className="mt-1 text-sm text-[#806D63]">
              Platform directory — invite staff to any restaurant, reset access,
              change roles.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => void load()}
          className="inline-flex items-center gap-2 rounded-xl border border-[#E9DED5] bg-white px-3 py-2 text-xs font-semibold"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Refresh
        </button>
      </div>

      <form
        onSubmit={invite}
        className="rounded-2xl border border-[#E9DED5] bg-white p-5 shadow-sm"
      >
        <div className="mb-4 flex items-center gap-2 text-sm font-bold text-[#2B1A15]">
          <UserPlus className="h-4 w-4" />
          Invite / attach staff
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <label className="block text-xs font-semibold text-[#806D63]">
            Restaurant
            <select
              required
              className="mt-1 w-full rounded-xl border border-[#E9DED5] px-3 py-2 text-sm"
              value={restaurantId}
              onChange={(e) => setRestaurantId(e.target.value)}
            >
              <option value="">Select…</option>
              {restaurants.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name}
                </option>
              ))}
            </select>
          </label>
          <label className="block text-xs font-semibold text-[#806D63]">
            Role
            <select
              className="mt-1 w-full rounded-xl border border-[#E9DED5] px-3 py-2 text-sm"
              value={membershipRole}
              onChange={(e) => setMembershipRole(e.target.value)}
            >
              {ROLE_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </label>
          <label className="block text-xs font-semibold text-[#806D63]">
            Full name
            <input
              className="mt-1 w-full rounded-xl border border-[#E9DED5] px-3 py-2 text-sm"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
            />
          </label>
          <label className="block text-xs font-semibold text-[#806D63]">
            Email
            <input
              required
              type="email"
              className="mt-1 w-full rounded-xl border border-[#E9DED5] px-3 py-2 text-sm"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </label>
          <label className="block text-xs font-semibold text-[#806D63]">
            Password (new users)
            <input
              type="password"
              minLength={8}
              className="mt-1 w-full rounded-xl border border-[#E9DED5] px-3 py-2 text-sm"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </label>
        </div>
        <button
          type="submit"
          disabled={saving}
          className="mt-4 rounded-xl bg-[#3A2018] px-4 py-2.5 text-sm font-bold text-white disabled:opacity-60"
        >
          {saving ? "Saving…" : "Invite"}
        </button>
      </form>

      <div className="flex flex-wrap items-center gap-2">
        <div className="relative min-w-[200px] flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#806D63]" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") void load();
            }}
            placeholder="Search email or name…"
            className="w-full rounded-xl border border-[#E9DED5] bg-white py-2 pr-3 pl-9 text-sm"
          />
        </div>
        <select
          className="rounded-xl border border-[#E9DED5] bg-white px-3 py-2 text-xs font-semibold"
          value={scope}
          onChange={(e) => setScope(e.target.value)}
        >
          <option value="staff">Staff + platform</option>
          <option value="customers">Customers</option>
          <option value="platform">Platform admins</option>
          <option value="all">All</option>
        </select>
        <select
          className="rounded-xl border border-[#E9DED5] bg-white px-3 py-2 text-xs font-semibold"
          value={roleFilter}
          onChange={(e) => setRoleFilter(e.target.value)}
        >
          <option value="">Any membership role</option>
          {ROLE_OPTIONS.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
          <option value="platform_admin">Platform admin</option>
        </select>
        <select
          className="rounded-xl border border-[#E9DED5] bg-white px-3 py-2 text-xs font-semibold"
          value={restaurantFilter}
          onChange={(e) => setRestaurantFilter(e.target.value)}
        >
          <option value="">All restaurants</option>
          {restaurants.map((r) => (
            <option key={r.id} value={r.id}>
              {r.name}
            </option>
          ))}
        </select>
        <button
          type="button"
          onClick={() => void load()}
          className="rounded-xl bg-[#3A2018] px-3 py-2 text-xs font-bold text-white"
        >
          Apply
        </button>
      </div>

      {error ? (
        <p className="text-sm font-medium text-[#D9362B]">{error}</p>
      ) : null}

      <div className="overflow-hidden rounded-2xl border border-[#E9DED5] bg-white shadow-sm">
        <div className="border-b border-[#E9DED5] px-5 py-3 text-xs font-bold tracking-wider text-[#806D63] uppercase">
          Directory · {filteredHint}
        </div>
        {loading ? (
          <p className="p-5 text-sm text-[#806D63]">Loading…</p>
        ) : users.length === 0 ? (
          <p className="p-5 text-sm text-[#806D63]">No users match.</p>
        ) : (
          <ul className="divide-y divide-[#E9DED5]">
            {users.map((u) => (
              <li key={u.id} className="space-y-3 px-5 py-4">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div>
                    <div className="font-semibold text-[#2B1A15]">
                      {u.full_name}
                      {u.is_platform_admin ? (
                        <span className="ml-2 rounded-md bg-[#3A2018] px-1.5 py-0.5 text-[10px] font-bold text-white">
                          Platform
                        </span>
                      ) : null}
                      {!u.is_active ? (
                        <span className="ml-2 rounded-md bg-[#D9362B]/10 px-1.5 py-0.5 text-[10px] font-bold text-[#D9362B]">
                          Inactive
                        </span>
                      ) : null}
                    </div>
                    <div className="text-xs text-[#806D63]">{u.email}</div>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        void api
                          .updatePlatformUser(u.id, {
                            is_active: !u.is_active,
                          })
                          .then(() => load())
                          .catch((err) =>
                            setError(
                              err instanceof Error ? err.message : "Update failed"
                            )
                          )
                      }
                      className="rounded-lg border border-[#E9DED5] px-2.5 py-1.5 text-xs font-semibold"
                    >
                      {u.is_active ? "Deactivate" : "Activate"}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const pw = window.prompt(
                          `New password for ${u.email} (min 8 chars)`
                        );
                        if (!pw || pw.length < 8) return;
                        void api
                          .updatePlatformUser(u.id, { password: pw })
                          .then(() => load())
                          .catch((err) =>
                            setError(
                              err instanceof Error
                                ? err.message
                                : "Password reset failed"
                            )
                          );
                      }}
                      className="rounded-lg border border-[#E9DED5] px-2.5 py-1.5 text-xs font-semibold"
                    >
                      Reset password
                    </button>
                  </div>
                </div>
                {u.memberships?.length ? (
                  <div className="flex flex-wrap gap-2">
                    {u.memberships.map((m) => (
                      <div
                        key={m.id}
                        className="flex flex-wrap items-center gap-2 rounded-xl border border-[#E9DED5] bg-[#FFFCF7] px-2.5 py-1.5"
                      >
                        <span className="text-xs font-semibold text-[#2B1A15]">
                          {m.restaurant_name}
                        </span>
                        <select
                          className="rounded-md border border-[#E9DED5] px-1.5 py-0.5 text-[11px] font-semibold capitalize"
                          value={m.role}
                          onChange={(e) =>
                            void api
                              .updatePlatformMembership(m.id, {
                                role: e.target.value,
                              })
                              .then(() => load())
                              .catch((err) =>
                                setError(
                                  err instanceof Error
                                    ? err.message
                                    : "Role update failed"
                                )
                              )
                          }
                        >
                          {ROLE_OPTIONS.map((o) => (
                            <option key={o.value} value={o.value}>
                              {o.label}
                            </option>
                          ))}
                        </select>
                        <button
                          type="button"
                          onClick={() =>
                            void api
                              .updatePlatformMembership(m.id, {
                                is_active: !m.is_active,
                              })
                              .then(() => load())
                              .catch((err) =>
                                setError(
                                  err instanceof Error
                                    ? err.message
                                    : "Membership update failed"
                                )
                              )
                          }
                          className={`rounded-md px-1.5 py-0.5 text-[10px] font-bold ${
                            m.is_active
                              ? "bg-[#4D8A35]/15 text-[#4D8A35]"
                              : "bg-[#D9362B]/10 text-[#D9362B]"
                          }`}
                        >
                          {m.is_active ? "Active" : "Off"}
                        </button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-[#806D63]">No restaurant memberships</p>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
