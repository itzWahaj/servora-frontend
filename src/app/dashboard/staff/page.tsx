"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  KeyRound,
  RefreshCw,
  Search,
  UserPlus,
  Users,
  X,
  Shield,
  ChefHat,
  ConciergeBell,
  Truck,
  Crown,
} from "lucide-react";
import { api } from "@/lib/api";
import type { StaffMembership } from "@/types";
import { useRestaurant } from "@/lib/store";
import { StyledSelect } from "@/components/ui/styled-select";
import { AnimatedModal } from "@/components/ui/AnimatedModal";
import { cn } from "@/lib/utils";

const EASE = [0.22, 1, 0.36, 1] as const;

const ROLE_OPTIONS = [
  { value: "admin", label: "Admin" },
  { value: "kitchen", label: "Kitchen" },
  { value: "waiter", label: "Waiter" },
  { value: "delivery", label: "Delivery" },
] as const;

const TEAM_ROLE_OPTIONS = [
  { value: "owner", label: "Owner" },
  { value: "admin", label: "Admin" },
  { value: "kitchen", label: "Kitchen" },
  { value: "waiter", label: "Waiter" },
  { value: "delivery", label: "Delivery" },
];

const ROLE_HINT: Record<string, string> = {
  owner: "Full control of this restaurant",
  admin: "Ops: menu, staff, settings, orders",
  kitchen: "Kitchen portal + live orders + 86",
  waiter: "Waiter POS + live orders",
  delivery: "Delivery / runner (orders board)",
};

const ROLE_ICON: Record<string, React.ComponentType<{ className?: string }>> = {
  owner: Crown,
  admin: Shield,
  kitchen: ChefHat,
  waiter: ConciergeBell,
  delivery: Truck,
};

const ROLE_PILL: Record<string, string> = {
  owner: "bg-[#D9A51C]/20 text-[#3A2018]",
  admin: "bg-[#3A2018]/10 text-[#3A2018]",
  kitchen: "bg-[#D9362B]/10 text-[#D9362B]",
  waiter: "bg-[#4D8A35]/15 text-[#4D8A35]",
  delivery: "bg-[#806D63]/15 text-[#806D63]",
};

function initials(name: string, email: string) {
  const base = (name || email || "?").trim();
  const parts = base.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
  return base.slice(0, 2).toUpperCase();
}

function formatJoined(iso?: string) {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export default function StaffPage() {
  const { user } = useRestaurant();
  const [staff, setStaff] = useState<StaffMembership[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [modalError, setModalError] = useState("");
  const [q, setQ] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");
  const [inviteOpen, setInviteOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [role, setRole] = useState<string>("kitchen");
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [flashId, setFlashId] = useState<number | null>(null);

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

  const closeInvite = () => {
    setInviteOpen(false);
    setModalError("");
  };

  const invite = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setModalError("");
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
      closeInvite();
      await load();
    } catch (err) {
      setModalError(err instanceof Error ? err.message : "Invite failed");
    } finally {
      setSaving(false);
    }
  };

  const setActive = async (id: number, is_active: boolean) => {
    setBusyId(id);
    try {
      await api.updateStaffMembership(id, { is_active });
      setFlashId(id);
      window.setTimeout(() => setFlashId(null), 900);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Update failed");
    } finally {
      setBusyId(null);
    }
  };

  const changeRole = async (id: number, nextRole: string) => {
    setBusyId(id);
    try {
      await api.updateStaffMembership(id, { role: nextRole });
      setFlashId(id);
      window.setTimeout(() => setFlashId(null), 900);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Role update failed");
    } finally {
      setBusyId(null);
    }
  };

  const resetPassword = async (m: StaffMembership) => {
    const pw = window.prompt(
      `New password for ${m.email} (min 8 characters).`
    );
    if (!pw || pw.length < 8) return;
    setBusyId(m.id);
    try {
      await api.inviteStaff({
        email: m.email,
        password: pw,
        full_name: m.full_name,
        role: m.role,
      });
      setError("");
      setFlashId(m.id);
      window.setTimeout(() => setFlashId(null), 900);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Password reset failed");
    } finally {
      setBusyId(null);
    }
  };

  if (!canManage) {
    return (
      <div className="p-8 text-sm text-[#806D63]">
        Only owners and admins can manage staff.
      </div>
    );
  }

  return (
    <div className="relative mx-auto max-w-6xl space-y-6 overflow-hidden p-6 md:p-8">
      <div
        aria-hidden
        className="pointer-events-none absolute -top-24 -right-16 h-56 w-56 rounded-full bg-[#D9A51C]/15 blur-3xl"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute top-40 -left-20 h-48 w-48 rounded-full bg-[#3A2018]/10 blur-3xl"
      />

      <motion.div
        className="relative flex flex-wrap items-start justify-between gap-4"
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease: EASE }}
      >
        <div className="flex items-start gap-3">
          <motion.div
            className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#3A2018] text-[#D9A51C] shadow-lg shadow-[#3A2018]/20"
            whileHover={{ scale: 1.06, rotate: -4 }}
            transition={{ type: "spring", stiffness: 400, damping: 18 }}
          >
            <Users className="h-5 w-5" />
          </motion.div>
          <div>
            <h1 className="text-2xl font-black tracking-tight text-[#2B1A15]">
              Staff
            </h1>
            <p className="mt-1 text-sm text-[#806D63]">
              Manage kitchen, waiter, delivery, and admin access for this
              restaurant.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <motion.button
            type="button"
            onClick={() => void load()}
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.97 }}
            className="inline-flex items-center gap-2 rounded-xl border border-[#E9DED5] bg-white/90 px-3 py-2.5 text-xs font-semibold text-[#3A2018] shadow-sm backdrop-blur"
          >
            <RefreshCw
              className={cn("h-3.5 w-3.5", loading && "animate-spin")}
            />
            Refresh
          </motion.button>
          <motion.button
            type="button"
            onClick={() => {
              setModalError("");
              setInviteOpen(true);
            }}
            whileHover={{ scale: 1.03, y: -1 }}
            whileTap={{ scale: 0.97 }}
            className="inline-flex items-center gap-2 rounded-xl bg-[#3A2018] px-4 py-2.5 text-sm font-bold text-white shadow-lg shadow-[#3A2018]/25"
          >
            <UserPlus className="h-4 w-4 text-[#D9A51C]" />
            Staff
          </motion.button>
        </div>
      </motion.div>

      <motion.div
        className="relative grid grid-cols-2 gap-2 sm:grid-cols-5"
        initial="hidden"
        animate="show"
        variants={{
          hidden: {},
          show: { transition: { staggerChildren: 0.06 } },
        }}
      >
        {(["owner", "admin", "kitchen", "waiter", "delivery"] as const).map(
          (r) => {
            const Icon = ROLE_ICON[r] || Shield;
            const active = roleFilter === r;
            return (
              <motion.button
                key={r}
                type="button"
                variants={{
                  hidden: { opacity: 0, y: 10 },
                  show: { opacity: 1, y: 0, transition: { ease: EASE } },
                }}
                whileHover={{ y: -2 }}
                whileTap={{ scale: 0.98 }}
                onClick={() =>
                  setRoleFilter((prev) => (prev === r ? "all" : r))
                }
                className={cn(
                  "rounded-2xl border px-3 py-3 text-left transition-shadow",
                  active
                    ? "border-[#3A2018] bg-[#3A2018] text-white shadow-md shadow-[#3A2018]/25"
                    : "border-[#E9DED5] bg-white/90 text-[#2B1A15] shadow-sm hover:border-[#D9A51C]/50 hover:shadow-md"
                )}
              >
                <div className="mb-1 flex items-center justify-between">
                  <span className="text-[10px] font-bold tracking-wider uppercase opacity-80">
                    {r}
                  </span>
                  <Icon
                    className={cn(
                      "h-3.5 w-3.5",
                      active ? "text-[#D9A51C]" : "text-[#806D63]"
                    )}
                  />
                </div>
                <div className="text-xl font-black tabular-nums">
                  {counts[r] || 0}
                </div>
              </motion.button>
            );
          }
        )}
      </motion.div>

      <motion.div
        className="relative flex flex-col gap-3 sm:flex-row sm:items-center"
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.15, duration: 0.4, ease: EASE }}
      >
        <div className="relative min-w-0 flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#806D63]" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search by name, email, or role…"
            className="w-full rounded-2xl border border-[#E9DED5] bg-white/90 py-3 pr-3 pl-10 text-sm shadow-sm outline-none transition focus:border-[#D9A51C] focus:ring-2 focus:ring-[#D9A51C]/20"
          />
        </div>
        {roleFilter !== "all" ? (
          <motion.button
            type="button"
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setRoleFilter("all")}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#E9DED5] bg-white px-3 py-2.5 text-xs font-semibold text-[#806D63]"
          >
            Clear {roleFilter} filter
            <X className="h-3.5 w-3.5" />
          </motion.button>
        ) : null}
      </motion.div>

      {error ? (
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="text-sm font-medium text-[#D9362B]"
        >
          {error}
        </motion.p>
      ) : null}

      <motion.div
        className="relative overflow-hidden rounded-3xl border border-[#E9DED5] bg-white shadow-[0_12px_40px_rgba(58,32,24,0.06)]"
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2, duration: 0.45, ease: EASE }}
      >
        <div className="flex items-center justify-between border-b border-[#E9DED5] bg-[#FFFCF7]/80 px-5 py-3.5 backdrop-blur">
          <div className="text-xs font-bold tracking-wider text-[#806D63] uppercase">
            Team directory
            <span className="ml-2 rounded-full bg-[#F5EDE4] px-2 py-0.5 text-[10px] font-black text-[#3A2018]">
              {filtered.length}
            </span>
          </div>
          <p className="hidden text-[11px] text-[#806D63] sm:block">
            Change role · activate · reset password
          </p>
        </div>

        {loading ? (
          <div className="space-y-3 p-5">
            {[0, 1, 2].map((i) => (
              <div
                key={i}
                className="h-14 animate-pulse rounded-2xl bg-[#F5EDE4]"
                style={{ animationDelay: `${i * 80}ms` }}
              />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center gap-3 px-6 py-16 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#F5EDE4] text-[#806D63]">
              <Users className="h-6 w-6" />
            </div>
            <p className="text-sm font-semibold text-[#2B1A15]">
              No matching staff
            </p>
            <p className="max-w-sm text-xs text-[#806D63]">
              {roleFilter !== "all"
                ? `Nobody with the ${roleFilter} role yet — invite one or clear the filter.`
                : "Invite your first kitchen or waiter account with the Staff button."}
            </p>
            <button
              type="button"
              onClick={() => {
                setRoleFilter("all");
                setInviteOpen(true);
              }}
              className="mt-1 rounded-xl bg-[#3A2018] px-4 py-2 text-xs font-bold text-white"
            >
              Add staff
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] border-collapse text-left">
              <thead>
                <tr className="border-b border-[#E9DED5] text-[10px] font-bold tracking-wider text-[#806D63] uppercase">
                  <th className="px-5 py-3 font-bold">Member</th>
                  <th className="px-3 py-3 font-bold">Role</th>
                  <th className="px-3 py-3 font-bold">Status</th>
                  <th className="px-3 py-3 font-bold">Joined</th>
                  <th className="px-5 py-3 text-right font-bold">Actions</th>
                </tr>
              </thead>
              <tbody>
                <AnimatePresence mode="popLayout">
                  {filtered.map((m, index) => {
                    const Icon = ROLE_ICON[m.role] || Shield;
                    return (
                      <motion.tr
                        key={m.id}
                        layout
                        initial={{ opacity: 0, y: 8 }}
                        animate={{
                          opacity: 1,
                          y: 0,
                          backgroundColor:
                            flashId === m.id
                              ? "rgba(217, 165, 28, 0.12)"
                              : "rgba(255,255,255,0)",
                        }}
                        exit={{ opacity: 0, height: 0 }}
                        transition={{
                          delay: Math.min(index * 0.03, 0.24),
                          duration: 0.35,
                          ease: EASE,
                        }}
                        className={cn(
                          "group border-b border-[#E9DED5]/80 transition-colors hover:bg-[#FFFCF7]",
                          busyId === m.id && "opacity-70"
                        )}
                      >
                        <td className="px-5 py-3.5">
                          <div className="flex items-center gap-3">
                            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#3A2018] text-xs font-black text-[#D9A51C] shadow-sm transition group-hover:scale-105">
                              {initials(m.full_name, m.email)}
                            </div>
                            <div className="min-w-0">
                              <div className="truncate font-bold text-[#2B1A15]">
                                {m.full_name || m.email.split("@")[0]}
                              </div>
                              <div className="truncate text-xs text-[#806D63]">
                                {m.email}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="px-3 py-3.5">
                          <div className="flex flex-col gap-1.5">
                            <span
                              className={cn(
                                "inline-flex w-fit items-center gap-1 rounded-lg px-2 py-0.5 text-[10px] font-bold capitalize",
                                ROLE_PILL[m.role] || ROLE_PILL.admin
                              )}
                            >
                              <Icon className="h-3 w-3" />
                              {m.role}
                            </span>
                            <StyledSelect
                              className="w-[9rem]"
                              buttonClassName="min-w-0 px-2.5 py-1.5 text-xs capitalize"
                              value={m.role}
                              onChange={(next) => void changeRole(m.id, next)}
                              disabled={
                                (m.role === "owner" &&
                                  user?.role !== "owner") ||
                                busyId === m.id
                              }
                              options={TEAM_ROLE_OPTIONS}
                              aria-label={`Role for ${m.email}`}
                            />
                          </div>
                        </td>
                        <td className="px-3 py-3.5">
                          <span
                            className={cn(
                              "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-bold",
                              m.is_active
                                ? "bg-[#4D8A35]/15 text-[#4D8A35]"
                                : "bg-[#D9362B]/10 text-[#D9362B]"
                            )}
                          >
                            <span
                              className={cn(
                                "h-1.5 w-1.5 rounded-full",
                                m.is_active
                                  ? "animate-pulse bg-[#4D8A35]"
                                  : "bg-[#D9362B]"
                              )}
                            />
                            {m.is_active ? "Active" : "Inactive"}
                          </span>
                        </td>
                        <td className="px-3 py-3.5 text-xs font-medium text-[#806D63]">
                          {formatJoined(m.created_at)}
                        </td>
                        <td className="px-5 py-3.5">
                          <div className="flex flex-wrap items-center justify-end gap-2">
                            <motion.button
                              type="button"
                              whileHover={{ scale: 1.04 }}
                              whileTap={{ scale: 0.96 }}
                              disabled={busyId === m.id}
                              onClick={() =>
                                void setActive(m.id, !m.is_active)
                              }
                              className="rounded-xl border border-[#E9DED5] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#3A2018] transition hover:border-[#3A2018]/30 hover:bg-[#F5EDE4] disabled:opacity-50"
                            >
                              {m.is_active ? "Deactivate" : "Activate"}
                            </motion.button>
                            <motion.button
                              type="button"
                              whileHover={{ scale: 1.04 }}
                              whileTap={{ scale: 0.96 }}
                              disabled={busyId === m.id}
                              onClick={() => void resetPassword(m)}
                              className="inline-flex items-center gap-1 rounded-xl border border-[#E9DED5] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#3A2018] transition hover:border-[#D9A51C]/50 hover:bg-[#FFF8EC] disabled:opacity-50"
                              title="Reset password"
                            >
                              <KeyRound className="h-3.5 w-3.5 text-[#D9A51C]" />
                              Password
                            </motion.button>
                          </div>
                        </td>
                      </motion.tr>
                    );
                  })}
                </AnimatePresence>
              </tbody>
            </table>
          </div>
        )}
      </motion.div>

      <AnimatedModal
        open={inviteOpen}
        onClose={closeInvite}
        sheetOnMobile
        labelledBy="invite-staff-title"
        panelClassName="max-w-lg rounded-t-3xl border border-[#E9DED5] bg-white sm:rounded-3xl"
      >
        <div className="border-b border-[#E9DED5] px-5 py-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2
                id="invite-staff-title"
                className="text-lg font-black tracking-tight text-[#2B1A15]"
              >
                Add staff
              </h2>
              <p className="mt-1 text-xs text-[#806D63]">
                Create or attach a kitchen, waiter, delivery, or admin account.
              </p>
            </div>
            <button
              type="button"
              onClick={closeInvite}
              className="rounded-xl border border-[#E9DED5] p-2 text-[#806D63] transition hover:bg-[#F5EDE4] hover:text-[#3A2018]"
              aria-label="Close"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <form onSubmit={invite} className="space-y-4 p-5">
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block text-xs font-semibold text-[#806D63] sm:col-span-2">
              Full name
              <input
                className="mt-1.5 w-full rounded-xl border border-[#E9DED5] bg-[#FFFCF7] px-3 py-2.5 text-sm text-[#2B1A15] outline-none transition focus:border-[#D9A51C] focus:ring-2 focus:ring-[#D9A51C]/20"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Ali Khan"
                autoFocus
              />
            </label>
            <label className="block text-xs font-semibold text-[#806D63] sm:col-span-2">
              Role
              <StyledSelect
                className="mt-1.5"
                value={role}
                onChange={setRole}
                options={
                  user?.role === "owner"
                    ? [...ROLE_OPTIONS, { value: "owner", label: "Owner" }]
                    : [...ROLE_OPTIONS]
                }
                aria-label="Invite role"
              />
              <span className="mt-1.5 block text-[11px] font-medium text-[#806D63]">
                {ROLE_HINT[role] || ""}
              </span>
            </label>
            <label className="block text-xs font-semibold text-[#806D63]">
              Email
              <input
                required
                type="email"
                className="mt-1.5 w-full rounded-xl border border-[#E9DED5] bg-[#FFFCF7] px-3 py-2.5 text-sm text-[#2B1A15] outline-none transition focus:border-[#D9A51C] focus:ring-2 focus:ring-[#D9A51C]/20"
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
                className="mt-1.5 w-full rounded-xl border border-[#E9DED5] bg-[#FFFCF7] px-3 py-2.5 text-sm text-[#2B1A15] outline-none transition focus:border-[#D9A51C] focus:ring-2 focus:ring-[#D9A51C]/20"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Min 8 characters"
              />
            </label>
          </div>

          {modalError ? (
            <p className="text-sm font-medium text-[#D9362B]">{modalError}</p>
          ) : null}

          <div className="flex flex-wrap justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={closeInvite}
              className="rounded-xl border border-[#E9DED5] px-4 py-2.5 text-sm font-semibold text-[#806D63]"
            >
              Cancel
            </button>
            <motion.button
              type="submit"
              disabled={saving}
              whileHover={{ scale: saving ? 1 : 1.02 }}
              whileTap={{ scale: saving ? 1 : 0.98 }}
              className="rounded-xl bg-[#3A2018] px-5 py-2.5 text-sm font-bold text-white disabled:opacity-60"
            >
              {saving ? "Saving…" : "Invite staff"}
            </motion.button>
          </div>
        </form>
      </AnimatedModal>
    </div>
  );
}
