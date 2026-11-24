"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { KeyRound, RefreshCw, Search, UserPlus, Users } from "lucide-react";
import { api } from "@/lib/api";
import type { StaffMembership } from "@/types";
import { useRestaurant } from "@/lib/store";

const ROLE_OPTIONS = [
  { value: "admin", label: "Admin" },
  { value: "kitchen", label: "Kitchen" },
  { value: "waiter", label: "Waiter" },
  { value: "delivery", label: "Delivery" },
] as const;

const ROLE_HINT: Record<string, string> = {
  owner: "Full control of this restaurant",
  admin: "Ops: menu, staff, settings, orders",
  kitchen: "Kitchen portal + live orders + 86",
  waiter: "Waiter POS + live orders",
  delivery: "Delivery / runner (orders board)",
};

export default function StaffPage() {
  const { user } = useRestaurant();
  const [staff, setStaff] = useState<StaffMembership[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [q, setQ] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [role, setRole] = useState<string>("kitchen");
  const [saving, setSaving] = useState(false);

  const canManage =
    user?.role === "owner" || user?.role === "admin" || user?.isPlatformAdmin;

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = (await api.listStaff()) as StaffMembership[];
      setStaff(Array.isArray(data) ? data : []);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load staff");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!canManage) return;
    let cancelled = false;
    void (async () => {
      try {
        const data = (await api.listStaff()) as StaffMembership[];
        if (cancelled) return;
        setStaff(Array.isArray(data) ? data : []);
        setError("");
      } catch (e) {
        if (!cancelled)
          setError(e instanceof Error ? e.message : "Failed to load staff");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [canManage]);

  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase();
    return staff.filter((m) => {
      if (roleFilter !== "all" && m.role !== roleFilter) return false;
      if (!term) return true;
      return (
        m.email.toLowerCase().includes(term) ||
        (m.full_name || "").toLowerCase().includes(term) ||
        m.role.toLowerCase().includes(term)
      );
    });
  }, [staff, q, roleFilter]);

  const counts = useMemo(() => {
    const c: Record<string, number> = {};
    for (const m of staff) c[m.role] = (c[m.role] || 0) + 1;
    return c;
  }, [staff]);

  const invite = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      await api.inviteStaff({
        email: email.trim(),
        password: password || undefined,
        full_name: fullName.trim() || undefined,
        role,
      });
      setEmail("");
      setPassword("");
      setFullName("");
      setRole("kitchen");
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Invite failed");
    } finally {
      setSaving(false);
    }
  };

  const setActive = async (id: number, is_active: boolean) => {
    try {
      await api.updateStaffMembership(id, { is_active });
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Update failed");
    }
  };

  const changeRole = async (id: number, nextRole: string) => {
    try {
      await api.updateStaffMembership(id, { role: nextRole });
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Role update failed");
    }
  };

  const resetPassword = async (m: StaffMembership) => {
    const pw = window.prompt(
      `New password for ${m.email} (min 8 characters). Re-invites with same email also work.`
    );
    if (!pw || pw.length < 8) return;
    try {
      await api.inviteStaff({
        email: m.email,
        password: pw,
        full_name: m.full_name,
        role: m.role,
      });
      setError("");
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Password reset failed");
    }
  };

  if (!canManage) {
    return (
      <div className="p-8 text-sm text-[#806D63]">
        Only owners and admins can manage users.
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl space-y-8 p-6 md:p-8">
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#3A2018] text-[#D9A51C]">
            <Users className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-[#2B1A15]">
              Users & staff
            </h1>
            <p className="mt-1 text-sm text-[#806D63]">
              Invite kitchen, waiter, delivery, or admin accounts for this
              restaurant.
            </p>
          </div>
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

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
        {(["owner", "admin", "kitchen", "waiter", "delivery"] as const).map(
          (r) => (
            <button
              key={r}
              type="button"
              onClick={() =>
                setRoleFilter((prev) => (prev === r ? "all" : r))
              }
              className={`rounded-xl border px-3 py-2 text-left ${
                roleFilter === r
                  ? "border-[#3A2018] bg-[#3A2018] text-white"
                  : "border-[#E9DED5] bg-white text-[#2B1A15]"
              }`}
            >
              <div className="text-[10px] font-bold tracking-wider uppercase opacity-80">
                {r}
              </div>
              <div className="text-lg font-black">{counts[r] || 0}</div>
            </button>
          )
        )}
      </div>

      <form
        onSubmit={invite}
        className="rounded-2xl border border-[#E9DED5] bg-white p-5 shadow-sm"
      >
        <div className="mb-4 flex items-center gap-2 text-sm font-bold text-[#2B1A15]">
          <UserPlus className="h-4 w-4" />
          Invite user
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block text-xs font-semibold text-[#806D63]">
            Full name
            <input
              className="mt-1 w-full rounded-xl border border-[#E9DED5] px-3 py-2 text-sm text-[#2B1A15]"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Ali Khan"
            />
          </label>
          <label className="block text-xs font-semibold text-[#806D63]">
            Role
            <select
              className="mt-1 w-full rounded-xl border border-[#E9DED5] px-3 py-2 text-sm text-[#2B1A15]"
              value={role}
              onChange={(e) => setRole(e.target.value)}
            >
              {ROLE_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
              {user?.role === "owner" ? (
                <option value="owner">Owner</option>
              ) : null}
            </select>
            <span className="mt-1 block text-[11px] font-medium text-[#806D63]">
              {ROLE_HINT[role] || ""}
            </span>
          </label>
          <label className="block text-xs font-semibold text-[#806D63]">
            Email
            <input
              required
              type="email"
              className="mt-1 w-full rounded-xl border border-[#E9DED5] px-3 py-2 text-sm text-[#2B1A15]"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="staff@example.com"
            />
          </label>
          <label className="block text-xs font-semibold text-[#806D63]">
            Password (new users)
            <input
              type="password"
              minLength={8}
              className="mt-1 w-full rounded-xl border border-[#E9DED5] px-3 py-2 text-sm text-[#2B1A15]"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Min 8 characters"
            />
          </label>
        </div>
        {error ? (
          <p className="mt-3 text-sm font-medium text-[#D9362B]">{error}</p>
        ) : null}
        <button
          type="submit"
          disabled={saving}
          className="mt-4 rounded-xl bg-[#3A2018] px-4 py-2.5 text-sm font-bold text-white disabled:opacity-60"
        >
          {saving ? "Saving…" : "Invite"}
        </button>
      </form>

      <div className="relative">
        <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#806D63]" />
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search team…"
          className="w-full rounded-xl border border-[#E9DED5] bg-white py-2.5 pr-3 pl-9 text-sm"
        />
      </div>

      <div className="overflow-hidden rounded-2xl border border-[#E9DED5] bg-white shadow-sm">
        <div className="border-b border-[#E9DED5] px-5 py-3 text-xs font-bold tracking-wider text-[#806D63] uppercase">
          Team ({filtered.length}
          {roleFilter !== "all" ? ` · ${roleFilter}` : ""})
        </div>
        {loading ? (
          <p className="p-5 text-sm text-[#806D63]">Loading…</p>
        ) : filtered.length === 0 ? (
          <p className="p-5 text-sm text-[#806D63]">No matching staff.</p>
        ) : (
          <ul className="divide-y divide-[#E9DED5]">
            {filtered.map((m) => (
              <li
                key={m.id}
                className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div>
                  <div className="font-semibold text-[#2B1A15]">
                    {m.full_name || m.email}
                  </div>
                  <div className="text-xs text-[#806D63]">{m.email}</div>
                  <div className="mt-1 text-[11px] text-[#806D63]">
                    {ROLE_HINT[m.role] || m.role}
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <select
                    className="rounded-lg border border-[#E9DED5] px-2 py-1.5 text-xs font-semibold capitalize"
                    value={m.role}
                    onChange={(e) => void changeRole(m.id, e.target.value)}
                    disabled={m.role === "owner" && user?.role !== "owner"}
                  >
                    {["owner", "admin", "kitchen", "waiter", "delivery"].map(
                      (r) => (
                        <option key={r} value={r}>
                          {r}
                        </option>
                      )
                    )}
                  </select>
                  <span
                    className={`rounded-lg px-2 py-1 text-[10px] font-bold ${
                      m.is_active
                        ? "bg-[#4D8A35]/15 text-[#4D8A35]"
                        : "bg-[#D9362B]/10 text-[#D9362B]"
                    }`}
                  >
                    {m.is_active ? "Active" : "Off"}
                  </span>
                  <button
                    type="button"
                    onClick={() => void setActive(m.id, !m.is_active)}
                    className="rounded-lg border border-[#E9DED5] px-2.5 py-1.5 text-xs font-semibold text-[#3A2018]"
                  >
                    {m.is_active ? "Deactivate" : "Activate"}
                  </button>
                  <button
                    type="button"
                    onClick={() => void resetPassword(m)}
                    className="inline-flex items-center gap-1 rounded-lg border border-[#E9DED5] px-2.5 py-1.5 text-xs font-semibold text-[#3A2018]"
                    title="Reset password"
                  >
                    <KeyRound className="h-3.5 w-3.5" />
                    Password
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
