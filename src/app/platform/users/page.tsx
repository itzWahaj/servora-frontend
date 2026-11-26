"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  Building2,
  CheckCircle2,
  KeyRound,
  RefreshCw,
  RotateCcw,
  Search,
  Shield,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import Link from "next/link";
import { api } from "@/lib/api";
import { useRestaurant } from "@/lib/store";
import { useUnsavedChanges } from "@/lib/unsaved-changes";
import { CollapsibleCard } from "@/components/ui/collapsible-card";
import { PasswordInput } from "@/components/ui/password-input";
import { StyledSelect } from "@/components/ui/styled-select";
import { AnimatedModal } from "@/components/ui/AnimatedModal";
import { cn } from "@/lib/utils";

const EASE = [0.22, 1, 0.36, 1] as const;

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

const SCOPE_OPTIONS = [
  { value: "staff", label: "Staff + platform" },
  { value: "customers", label: "Customers" },
  { value: "platform", label: "Platform admins" },
  { value: "all", label: "All" },
];

export default function PlatformUsersPage() {
  const { user } = useRestaurant();
  const { setDirty, registerSaveHandler } = useUnsavedChanges();

  const [users, setUsers] = useState<PlatformUser[]>([]);
  const [restaurants, setRestaurants] = useState<RestaurantOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [modalError, setModalError] = useState("");
  const [q, setQ] = useState("");
  const [scope, setScope] = useState("staff");
  const [roleFilter, setRoleFilter] = useState("");
  const [restaurantFilter, setRestaurantFilter] = useState("");

  const [inviteOpen, setInviteOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [restaurantId, setRestaurantId] = useState("");
  const [membershipRole, setMembershipRole] = useState("kitchen");
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<number | null>(null);

  const [resetUser, setResetUser] = useState<PlatformUser | null>(null);
  const [resetPw, setResetPw] = useState("");
  const [resetPwConfirm, setResetPwConfirm] = useState("");
  const [resetError, setResetError] = useState("");
  const [resetSaving, setResetSaving] = useState(false);
  const [resetPhase, setResetPhase] = useState<"form" | "success">("form");

  const isDirty = Boolean(email.trim() || password || fullName.trim());

  const discardInvite = useCallback(() => {
    setEmail("");
    setPassword("");
    setFullName("");
    setMembershipRole("kitchen");
    setModalError("");
    setInviteOpen(false);
  }, []);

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
      setRestaurantId((prev) => prev || (list[0] ? String(list[0].id) : ""));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load users");
    } finally {
      setLoading(false);
    }
  }, [q, scope, roleFilter, restaurantFilter]);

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

  const invite = useCallback(async () => {
    if (!restaurantId) {
      setModalError("Select a restaurant.");
      return;
    }
    if (!email.trim()) {
      setModalError("Email is required.");
      return;
    }
    setSaving(true);
    setModalError("");
    setError("");
    try {
      await api.invitePlatformUser({
        email: email.trim(),
        password: password || undefined,
        full_name: fullName.trim() || undefined,
        restaurant_id: Number(restaurantId),
        membership_role: membershipRole,
      });
      discardInvite();
      await load();
    } catch (err) {
      setModalError(err instanceof Error ? err.message : "Invite failed");
    } finally {
      setSaving(false);
    }
  }, [
    restaurantId,
    email,
    password,
    fullName,
    membershipRole,
    discardInvite,
    load,
  ]);

  useEffect(() => {
    setDirty(isDirty);
    return () => setDirty(false);
  }, [isDirty, setDirty]);

  useEffect(() => {
    registerSaveHandler(() => invite());
    return () => registerSaveHandler(null);
  }, [registerSaveHandler, invite]);

  const restaurantSelectOptions = useMemo(
    () => [
      { value: "", label: "Select restaurant…" },
      ...restaurants.map((r) => ({ value: String(r.id), label: r.name })),
    ],
    [restaurants]
  );

  const roleFilterOptions = useMemo(
    () => [
      { value: "", label: "Any membership role" },
      ...ROLE_OPTIONS.map((o) => ({ value: o.value, label: o.label })),
      { value: "platform_admin", label: "Platform admin" },
    ],
    []
  );

  const restaurantFilterOptions = useMemo(
    () => [
      { value: "", label: "All restaurants" },
      ...restaurants.map((r) => ({ value: String(r.id), label: r.name })),
    ],
    [restaurants]
  );

  const filteredHint = useMemo(() => {
    if (loading) return "Loading…";
    return `${users.length} user${users.length === 1 ? "" : "s"}`;
  }, [loading, users.length]);

  type TenantMember = {
    user: PlatformUser;
    membership?: PlatformMembership;
  };

  type TenantGroup = {
    key: string;
    id: number | "platform";
    name: string;
    slug?: string;
    members: TenantMember[];
  };

  const tenantGroups = useMemo(() => {
    const byRestaurant = new Map<number, TenantGroup>();
    for (const r of restaurants) {
      if (restaurantFilter && String(r.id) !== restaurantFilter) continue;
      byRestaurant.set(r.id, {
        key: `r-${r.id}`,
        id: r.id,
        name: r.name,
        members: [],
      });
    }

    const platform: TenantGroup = {
      key: "platform",
      id: "platform",
      name: "Platform & unassigned",
      members: [],
    };

    for (const u of users) {
      const memberships = u.memberships || [];
      if (!memberships.length) {
        platform.members.push({ user: u });
        continue;
      }

      let placed = false;
      for (const m of memberships) {
        if (restaurantFilter && String(m.restaurant_id) !== restaurantFilter) {
          continue;
        }
        let group = byRestaurant.get(m.restaurant_id);
        if (!group) {
          group = {
            key: `r-${m.restaurant_id}`,
            id: m.restaurant_id,
            name: m.restaurant_name,
            slug: m.restaurant_slug,
            members: [],
          };
          byRestaurant.set(m.restaurant_id, group);
        }
        group.members.push({ user: u, membership: m });
        placed = true;
      }

      if (!placed && (u.is_platform_admin || !restaurantFilter)) {
        platform.members.push({ user: u });
      }
    }

    const tenants = [...byRestaurant.values()]
      .filter((g) => g.members.length > 0)
      .sort((a, b) => a.name.localeCompare(b.name));

    const groups: TenantGroup[] = [];
    if (platform.members.length > 0 && !restaurantFilter) {
      groups.push(platform);
    }
    groups.push(...tenants);
    return groups;
  }, [users, restaurants, restaurantFilter]);

  const toggleUserActive = (u: PlatformUser) => {
    setBusyId(u.id);
    void api
      .updatePlatformUser(u.id, { is_active: !u.is_active })
      .then(() => load())
      .catch((err) =>
        setError(err instanceof Error ? err.message : "Update failed")
      )
      .finally(() => setBusyId(null));
  };

  const openResetPassword = (u: PlatformUser) => {
    setResetUser(u);
    setResetPw("");
    setResetPwConfirm("");
    setResetError("");
    setResetPhase("form");
  };

  const closeResetPassword = () => {
    if (resetSaving) return;
    setResetUser(null);
    setResetPw("");
    setResetPwConfirm("");
    setResetError("");
    setResetPhase("form");
  };

  const submitResetPassword = async () => {
    if (!resetUser) return;
    const pw = resetPw.trim();
    if (pw.length < 8) {
      setResetError("Password must be at least 8 characters.");
      return;
    }
    if (pw !== resetPwConfirm.trim()) {
      setResetError("Passwords do not match.");
      return;
    }
    setResetSaving(true);
    setResetError("");
    setBusyId(resetUser.id);
    try {
      await api.updatePlatformUser(resetUser.id, { password: pw });
      setResetPhase("success");
      setResetPw("");
      setResetPwConfirm("");
      await load();
    } catch (err) {
      setResetError(
        err instanceof Error ? err.message : "Password reset failed"
      );
    } finally {
      setResetSaving(false);
      setBusyId(null);
    }
  };

  if (!user?.isPlatformAdmin) {
    return (
      <div className="p-8 text-sm text-[#806D63]">Platform admins only.</div>
    );
  }

  const inputClass =
    "mt-1.5 w-full min-w-0 rounded-xl border border-[#E9DED5] bg-[#FFFCF7] px-3 py-2.5 text-sm text-[#2B1A15] outline-none transition focus:border-[#D9A51C] focus:ring-2 focus:ring-[#D9A51C]/20";

  return (
    <div className="relative mx-auto max-w-6xl space-y-6 overflow-hidden p-6 pb-28 md:p-8">
      <div
        aria-hidden
        className="pointer-events-none absolute -top-24 -right-16 h-56 w-56 rounded-full bg-[#D9A51C]/15 blur-3xl"
      />

      <motion.div
        className="relative flex flex-wrap items-start justify-between gap-4"
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease: EASE }}
      >
        <div className="flex items-start gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#3A2018] text-[#D9A51C] shadow-lg shadow-[#3A2018]/20">
            <Users className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-2xl font-black tracking-tight text-[#2B1A15]">
              Users
            </h1>
            <p className="mt-1 text-sm text-[#806D63]">
              Platform directory — invite staff to any restaurant, reset access,
              change roles.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void load()}
            className="inline-flex items-center gap-2 rounded-xl border border-[#E9DED5] bg-white/90 px-3 py-2.5 text-xs font-semibold text-[#3A2018] shadow-sm"
          >
            <RefreshCw
              className={cn("h-3.5 w-3.5", loading && "animate-spin")}
            />
            Refresh
          </button>
          <button
            type="button"
            onClick={() => {
              setModalError("");
              setInviteOpen(true);
            }}
            className="inline-flex items-center gap-2 rounded-xl bg-[#3A2018] px-4 py-2.5 text-sm font-bold text-white shadow-lg shadow-[#3A2018]/25"
          >
            <UserPlus className="h-4 w-4 text-[#D9A51C]" />
            Invite staff
          </button>
        </div>
      </motion.div>

      <motion.div
        className="relative flex flex-col gap-3 lg:flex-row lg:items-center"
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1, duration: 0.4, ease: EASE }}
      >
        <div className="relative min-w-0 flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#806D63]" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") void load();
            }}
            placeholder="Search email or name…"
            className="w-full rounded-2xl border border-[#E9DED5] bg-white/90 py-3 pr-3 pl-10 text-sm shadow-sm outline-none transition focus:border-[#D9A51C] focus:ring-2 focus:ring-[#D9A51C]/20"
          />
        </div>
        <div className="grid w-full grid-cols-1 gap-2 sm:grid-cols-3 lg:w-auto lg:min-w-[28rem]">
          <StyledSelect
            value={scope}
            onChange={setScope}
            options={SCOPE_OPTIONS}
            aria-label="User scope"
          />
          <StyledSelect
            value={roleFilter}
            onChange={setRoleFilter}
            options={roleFilterOptions}
            aria-label="Membership role filter"
          />
          <StyledSelect
            value={restaurantFilter}
            onChange={setRestaurantFilter}
            options={restaurantFilterOptions}
            aria-label="Restaurant filter"
          />
        </div>
        <button
          type="button"
          onClick={() => void load()}
          className="rounded-xl bg-[#3A2018] px-4 py-2.5 text-xs font-bold text-white"
        >
          Apply
        </button>
      </motion.div>

      {error ? (
        <p className="text-sm font-medium text-[#D9362B]">{error}</p>
      ) : null}

      <motion.div
        className="relative space-y-3"
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.15, duration: 0.45, ease: EASE }}
      >
        <div className="flex items-center justify-between px-1">
          <div className="text-xs font-bold tracking-wider text-[#806D63] uppercase">
            Directory by tenant
            <span className="ml-2 rounded-full bg-[#F5EDE4] px-2 py-0.5 text-[10px] font-black text-[#3A2018]">
              {filteredHint}
            </span>
          </div>
          <p className="hidden text-[11px] text-[#806D63] sm:block">
            Grouped under each restaurant · roles per membership
          </p>
        </div>

        {loading ? (
          <div className="space-y-3">
            {[0, 1].map((i) => (
              <div
                key={i}
                className="h-28 animate-pulse rounded-3xl border border-[#E9DED5] bg-white"
              />
            ))}
          </div>
        ) : users.length === 0 || tenantGroups.length === 0 ? (
          <div className="flex flex-col items-center gap-3 rounded-3xl border border-dashed border-[#E9DED5] bg-white px-6 py-16 text-center shadow-sm">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#F5EDE4] text-[#806D63]">
              <Users className="h-6 w-6" />
            </div>
            <p className="text-sm font-semibold text-[#2B1A15]">No users match</p>
            <p className="max-w-sm text-xs text-[#806D63]">
              Adjust filters or invite staff to a restaurant.
            </p>
            <button
              type="button"
              onClick={() => setInviteOpen(true)}
              className="mt-1 inline-flex items-center gap-2 rounded-xl bg-[#3A2018] px-4 py-2.5 text-sm font-bold text-white"
            >
              <UserPlus className="h-4 w-4" />
              Invite staff
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            {tenantGroups.map((group) => {
              const isPlatform = group.id === "platform";
              return (
                <CollapsibleCard
                  key={group.key}
                  defaultOpen={false}
                  storageKey={`platform-users-group-${group.key}`}
                  icon={isPlatform ? Shield : Building2}
                  title={
                    <span className="inline-flex flex-wrap items-center gap-2">
                      <span>{group.name}</span>
                      <span className="rounded-full bg-[#F5EDE4] px-2 py-0.5 text-[10px] font-black tracking-normal text-[#3A2018] normal-case">
                        {group.members.length}{" "}
                        {group.members.length === 1 ? "member" : "members"}
                      </span>
                    </span>
                  }
                  description={
                    isPlatform
                      ? "Platform admins and accounts with no restaurant membership"
                      : group.slug
                        ? `Tenant · ${group.slug}`
                        : "Restaurant tenant staff"
                  }
                  headerRight={
                    !isPlatform && typeof group.id === "number" ? (
                      <Link
                        href={`/platform/restaurants/${group.id}`}
                        className="rounded-lg border border-[#E9DED5] bg-white px-2.5 py-1.5 text-[11px] font-bold text-[#3A2018] hover:border-[#D9A51C]/50 hover:bg-[#FFFCF7]"
                      >
                        Open tenant
                      </Link>
                    ) : null
                  }
                  bodyClassName="!p-0 !space-y-0"
                >
                  <ul className="divide-y divide-[#E9DED5]">
                    <AnimatePresence initial={false}>
                      {group.members.map(({ user: u, membership: m }) => (
                        <motion.li
                          key={`${group.key}-${u.id}-${m?.id ?? "none"}`}
                          layout
                          initial={{ opacity: 0, y: 6 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0 }}
                          className="space-y-3 px-5 py-4 transition-colors hover:bg-[#FFFCF7]"
                        >
                          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-2 font-semibold text-[#2B1A15]">
                                <span className="truncate">
                                  {u.full_name || u.email}
                                </span>
                                {u.is_platform_admin ? (
                                  <span className="rounded-md bg-[#3A2018] px-1.5 py-0.5 text-[10px] font-bold text-white">
                                    Platform
                                  </span>
                                ) : null}
                                {!u.is_active ? (
                                  <span className="rounded-md bg-[#D9362B]/10 px-1.5 py-0.5 text-[10px] font-bold text-[#D9362B]">
                                    Inactive
                                  </span>
                                ) : null}
                              </div>
                              <div className="text-xs text-[#806D63]">
                                {u.email}
                              </div>
                            </div>
                            <div className="flex flex-wrap gap-2">
                              <button
                                type="button"
                                disabled={busyId === u.id}
                                onClick={() => toggleUserActive(u)}
                                className="rounded-xl border border-[#E9DED5] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#3A2018] hover:bg-[#F5EDE4]"
                              >
                                {u.is_active ? "Deactivate" : "Activate"}
                              </button>
                              <button
                                type="button"
                                disabled={busyId === u.id}
                                onClick={() => openResetPassword(u)}
                                className="inline-flex items-center gap-1 rounded-xl border border-[#E9DED5] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#3A2018] hover:bg-[#F5EDE4]"
                              >
                                <KeyRound className="h-3.5 w-3.5 text-[#D9A51C]" />
                                Reset password
                              </button>
                            </div>
                          </div>

                          {m ? (
                            <div className="flex flex-wrap items-center gap-2 rounded-xl border border-[#E9DED5] bg-[#FFFCF7] px-2.5 py-2">
                              <span className="text-[10px] font-bold tracking-wider text-[#806D63] uppercase">
                                Role at this tenant
                              </span>
                              <StyledSelect
                                aria-label={`Role for ${u.email}`}
                                value={m.role}
                                onChange={(value) =>
                                  void api
                                    .updatePlatformMembership(m.id, {
                                      role: value,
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
                                options={ROLE_OPTIONS.map((o) => ({
                                  value: o.value,
                                  label: o.label,
                                }))}
                                className="w-[9.5rem]"
                                buttonClassName="min-w-0 rounded-lg border-[#E9DED5] bg-white px-2.5 py-1.5 text-[11px] font-semibold capitalize"
                              />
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
                                className={cn(
                                  "rounded-md px-1.5 py-0.5 text-[10px] font-bold",
                                  m.is_active
                                    ? "bg-[#4D8A35]/15 text-[#4D8A35]"
                                    : "bg-[#D9362B]/10 text-[#D9362B]"
                                )}
                              >
                                {m.is_active ? "Active" : "Off"}
                              </button>
                            </div>
                          ) : (
                            <p className="text-xs text-[#806D63]">
                              No restaurant memberships
                            </p>
                          )}
                        </motion.li>
                      ))}
                    </AnimatePresence>
                  </ul>
                </CollapsibleCard>
              );
            })}
          </div>
        )}
      </motion.div>

      <AnimatedModal
        open={Boolean(resetUser)}
        onClose={closeResetPassword}
        sheetOnMobile
        labelledBy="reset-password-title"
        zIndexClassName="z-[85]"
        panelClassName="flex max-h-[min(92vh,520px)] max-w-md flex-col rounded-t-3xl border border-[#E9DED5] bg-white sm:rounded-3xl"
      >
        <div className="shrink-0 border-b border-[#E9DED5] bg-white px-5 py-4">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h2
                id="reset-password-title"
                className="text-lg font-black tracking-tight text-[#2B1A15]"
              >
                {resetPhase === "success"
                  ? "Password updated"
                  : "Reset password"}
              </h2>
              <p className="mt-1 truncate text-xs text-[#806D63]">
                {resetUser
                  ? resetPhase === "success"
                    ? `New password is set for ${resetUser.email}`
                    : `Set a new password for ${resetUser.email}`
                  : ""}
              </p>
            </div>
            <button
              type="button"
              onClick={closeResetPassword}
              className="shrink-0 rounded-xl border border-[#E9DED5] p-2 text-[#806D63] transition hover:bg-[#F5EDE4] hover:text-[#3A2018]"
              aria-label="Close"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {resetPhase === "success" ? (
          <div className="flex flex-col items-center gap-4 px-5 py-8 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#4D8A35]/15 text-[#4D8A35]">
              <CheckCircle2 className="h-7 w-7" />
            </div>
            <div>
              <p className="text-sm font-bold text-[#2B1A15]">
                Password reset successfully
              </p>
              <p className="mt-1 text-xs text-[#806D63]">
                {resetUser?.full_name || resetUser?.email} can sign in with the
                new password right away.
              </p>
            </div>
            <button
              type="button"
              onClick={closeResetPassword}
              className="mt-1 rounded-xl bg-[#3A2018] px-5 py-2.5 text-sm font-bold text-white"
            >
              Done
            </button>
          </div>
        ) : (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void submitResetPassword();
            }}
            className="space-y-4 p-5"
          >
            <PasswordInput
              label="New password"
              value={resetPw}
              onChange={(e) => setResetPw(e.target.value)}
              placeholder="At least 8 characters"
              autoComplete="new-password"
              minLength={8}
              required
              autoFocus
            />
            <PasswordInput
              label="Confirm password"
              value={resetPwConfirm}
              onChange={(e) => setResetPwConfirm(e.target.value)}
              placeholder="Re-enter password"
              autoComplete="new-password"
              minLength={8}
              required
            />
            {resetError ? (
              <p className="text-sm font-medium text-[#D9362B]">{resetError}</p>
            ) : (
              <p className="text-[11px] text-[#806D63]">
                Minimum 8 characters. Share the new password securely with the
                user.
              </p>
            )}
            <div className="flex flex-wrap justify-end gap-2 border-t border-[#E9DED5] pt-4">
              <button
                type="button"
                onClick={closeResetPassword}
                disabled={resetSaving}
                className="rounded-xl border border-[#E9DED5] px-4 py-2.5 text-sm font-semibold text-[#806D63]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={resetSaving}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#3A2018] px-5 py-2.5 text-sm font-bold text-white disabled:opacity-60"
              >
                <KeyRound className="h-3.5 w-3.5 text-[#D9A51C]" />
                {resetSaving ? "Updating…" : "Update password"}
              </button>
            </div>
          </form>
        )}
      </AnimatedModal>

      <AnimatedModal
        open={inviteOpen}
        onClose={() => {
          if (email.trim() || password || fullName.trim()) {
            // Keep draft; only hide if empty — discard via sticky / dialog
            setInviteOpen(false);
            return;
          }
          discardInvite();
        }}
        sheetOnMobile
        labelledBy="invite-platform-user-title"
        zIndexClassName="z-[80]"
        panelClassName="flex max-h-[min(92vh,640px)] max-w-lg flex-col rounded-t-3xl border border-[#E9DED5] bg-white sm:rounded-3xl"
      >
        <div className="shrink-0 border-b border-[#E9DED5] bg-white px-5 py-4">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h2
                id="invite-platform-user-title"
                className="text-lg font-black tracking-tight text-[#2B1A15]"
              >
                Invite / attach staff
              </h2>
              <p className="mt-1 text-xs text-[#806D63]">
                Create or attach a user to any restaurant on the platform.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setInviteOpen(false)}
              className="shrink-0 rounded-xl border border-[#E9DED5] p-2 text-[#806D63] transition hover:bg-[#F5EDE4] hover:text-[#3A2018]"
              aria-label="Close"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void invite();
          }}
          className="min-h-0 flex-1 space-y-4 overflow-y-auto p-5"
        >
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block min-w-0 text-xs font-semibold text-[#806D63] sm:col-span-2">
              Restaurant
              <StyledSelect
                className="mt-1.5"
                value={restaurantId}
                onChange={setRestaurantId}
                options={restaurantSelectOptions}
                aria-label="Invite restaurant"
              />
            </label>
            <label className="block min-w-0 text-xs font-semibold text-[#806D63] sm:col-span-2">
              Role
              <StyledSelect
                className="mt-1.5"
                value={membershipRole}
                onChange={setMembershipRole}
                options={ROLE_OPTIONS.map((o) => ({
                  value: o.value,
                  label: o.label,
                }))}
                aria-label="Invite role"
              />
            </label>
            <label className="block min-w-0 text-xs font-semibold text-[#806D63] sm:col-span-2">
              Full name
              <input
                className={inputClass}
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Ali Khan"
                autoFocus
              />
            </label>
            <label className="block min-w-0 text-xs font-semibold text-[#806D63]">
              Email
              <input
                required
                type="email"
                className={inputClass}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="staff@example.com"
              />
            </label>
            <label className="block min-w-0 text-xs font-semibold text-[#806D63]">
              Password (new users)
              <input
                type="password"
                minLength={8}
                className={inputClass}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Min 8 characters"
              />
            </label>
          </div>

          {modalError ? (
            <p className="text-sm font-medium text-[#D9362B]">{modalError}</p>
          ) : null}

          <div className="flex flex-wrap justify-end gap-2 border-t border-[#E9DED5] pt-4">
            <button
              type="button"
              onClick={discardInvite}
              className="rounded-xl border border-[#E9DED5] px-4 py-2.5 text-sm font-semibold text-[#806D63]"
            >
              Discard
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-[#3A2018] px-5 py-2.5 text-sm font-bold text-white disabled:opacity-60"
            >
              {saving ? "Saving…" : "Invite"}
            </button>
          </div>
        </form>
      </AnimatedModal>

      {isDirty ? (
        <div className="pointer-events-none fixed inset-x-0 bottom-0 left-64 z-50 flex justify-center px-4 pb-4">
          <div className="pointer-events-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E9DED5] bg-white/95 px-4 py-3 shadow-[0_-8px_40px_rgba(58,32,24,0.12)] backdrop-blur-md">
            <p className="text-xs font-semibold text-[#806D63]">
              You have an unsaved invite draft
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={discardInvite}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#E9DED5] bg-[#F5EDE4] px-4 py-2.5 text-sm font-bold text-[#806D63] transition hover:bg-[#E9DED5] hover:text-[#3A2018]"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Discard
              </button>
              {!inviteOpen ? (
                <button
                  type="button"
                  onClick={() => setInviteOpen(true)}
                  className="rounded-xl border border-[#E9DED5] bg-white px-4 py-2.5 text-sm font-bold text-[#3A2018]"
                >
                  Resume invite
                </button>
              ) : null}
              <button
                type="button"
                disabled={saving}
                onClick={() => void invite()}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#3A2018] px-5 py-2.5 text-sm font-bold text-white transition hover:bg-[#4A2A20] active:scale-95 disabled:opacity-60"
              >
                <UserPlus className="h-3.5 w-3.5" />
                {saving ? "Saving…" : "Invite"}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
