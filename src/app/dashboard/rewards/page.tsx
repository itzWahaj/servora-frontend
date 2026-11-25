"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  Gift,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import { api } from "@/lib/api";
import type { LoyaltyReward, LoyaltyRewardWritePayload } from "@/types";
import { useRestaurant } from "@/lib/store";
import { StyledSelect } from "@/components/ui/styled-select";
import { AnimatedModal } from "@/components/ui/AnimatedModal";
import { cn } from "@/lib/utils";
import { mediaUrl } from "@/lib/mediaUrl";

const EASE = [0.22, 1, 0.36, 1] as const;

const STATUS_OPTIONS = [
  { value: "all", label: "All statuses" },
  { value: "claimable", label: "Claimable" },
  { value: "unclaimable", label: "Unclaimable" },
];

type FormState = {
  title: string;
  description: string;
  points_cost: string;
  image_url: string;
  menu_item_id: string;
  is_active: boolean;
};

const emptyForm = (): FormState => ({
  title: "",
  description: "",
  points_cost: "",
  image_url: "",
  menu_item_id: "",
  is_active: true,
});

function formFromReward(r: LoyaltyReward): FormState {
  return {
    title: r.title || "",
    description: r.description || "",
    points_cost: String(r.points_cost ?? ""),
    image_url: r.image_url || "",
    menu_item_id: r.menu_item_id != null ? String(r.menu_item_id) : "",
    is_active: r.is_active,
  };
}

function payloadFromForm(form: FormState): LoyaltyRewardWritePayload {
  const points_cost = Number(form.points_cost);
  const menuRaw = form.menu_item_id.trim();
  return {
    title: form.title.trim(),
    description: form.description.trim(),
    points_cost,
    image_url: form.image_url.trim(),
    is_active: form.is_active,
    menu_item_id: menuRaw ? Number(menuRaw) : null,
  };
}

function formatApiError(e: unknown, fallback: string) {
  const msg = e instanceof Error ? e.message : fallback;
  if (/no restaurant matches|not found/i.test(msg)) {
    return "Rewards API may be missing on the backend. Redeploy the API, run migrations, then refresh.";
  }
  if (/api error:\s*500|relation .*loyalty|no such table/i.test(msg)) {
    return "Reward tables may be missing. Run migrations on the API server, then refresh.";
  }
  return msg || fallback;
}

export default function RewardsPage() {
  const { user, menuItems, refreshMenu } = useRestaurant();
  const [rewards, setRewards] = useState<LoyaltyReward[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [modalError, setModalError] = useState("");
  const [q, setQ] = useState("");
  const [menuSearch, setMenuSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<LoyaltyReward | null>(null);
  const [form, setForm] = useState<FormState>(emptyForm);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<number | null>(null);

  const canManage =
    user?.role === "owner" || user?.role === "admin" || user?.isPlatformAdmin;

  const selectableMenu = useMemo(() => {
    const term = menuSearch.trim().toLowerCase();
    return [...(menuItems || [])]
      .filter((item) => item.is_available !== false)
      .filter((item) => {
        if (!term) return true;
        return (
          item.name.toLowerCase().includes(term) ||
          (item.description || "").toLowerCase().includes(term) ||
          (item.category_name || "").toLowerCase().includes(term)
        );
      })
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [menuItems, menuSearch]);

  const selectedMenuItem = useMemo(
    () =>
      (menuItems || []).find((m) => String(m.id) === form.menu_item_id) || null,
    [menuItems, form.menu_item_id]
  );

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = (await api.listLoyaltyRewards()) as LoyaltyReward[];
      setRewards(Array.isArray(data) ? data : []);
    } catch (e) {
      setError(formatApiError(e, "Failed to load rewards"));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!canManage) return;
    let cancelled = false;
    void (async () => {
      try {
        const data = (await api.listLoyaltyRewards()) as LoyaltyReward[];
        if (cancelled) return;
        setRewards(Array.isArray(data) ? data : []);
        setError("");
      } catch (e) {
        if (!cancelled) setError(formatApiError(e, "Failed to load rewards"));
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
    return rewards.filter((r) => {
      if (statusFilter === "claimable" && !r.is_active) return false;
      if (statusFilter === "unclaimable" && r.is_active) return false;
      if (!term) return true;
      return (
        r.title.toLowerCase().includes(term) ||
        (r.description || "").toLowerCase().includes(term) ||
        (r.menu_item_name || "").toLowerCase().includes(term)
      );
    });
  }, [rewards, q, statusFilter]);

  const counts = useMemo(() => {
    let claimable = 0;
    let unclaimable = 0;
    for (const r of rewards) {
      if (r.is_active) claimable += 1;
      else unclaimable += 1;
    }
    return { total: rewards.length, claimable, unclaimable };
  }, [rewards]);

  const openCreate = () => {
    setEditing(null);
    setForm(emptyForm());
    setMenuSearch("");
    setModalError("");
    setModalOpen(true);
    void refreshMenu();
  };

  const openEdit = (r: LoyaltyReward) => {
    setEditing(r);
    setForm(formFromReward(r));
    setMenuSearch("");
    setModalError("");
    setModalOpen(true);
    void refreshMenu();
  };

  const closeModal = () => {
    setModalOpen(false);
    setModalError("");
    setEditing(null);
    setMenuSearch("");
  };

  const selectMenuItem = (itemId: number) => {
    const item = (menuItems || []).find((m) => m.id === itemId);
    if (!item) return;
    setForm((prev) => ({
      ...prev,
      menu_item_id: String(item.id),
      title: item.name,
      description: item.description || "",
      image_url: item.image_url || "",
    }));
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setModalError("");
    const payload = payloadFromForm(form);
    if (!payload.menu_item_id) {
      setModalError("Select a menu item to offer as a reward.");
      return;
    }
    if (!payload.title) {
      setModalError("Selected item needs a name.");
      return;
    }
    if (!payload.points_cost || payload.points_cost <= 0) {
      setModalError("Enter how many points it costs to claim.");
      return;
    }
    setSaving(true);
    try {
      if (editing) {
        await api.updateLoyaltyReward(editing.id, payload);
      } else {
        await api.createLoyaltyReward({
          title: payload.title!,
          description: payload.description,
          points_cost: payload.points_cost!,
          image_url: payload.image_url,
          is_active: payload.is_active,
          menu_item_id: payload.menu_item_id,
        });
      }
      closeModal();
      await load();
    } catch (err) {
      setModalError(err instanceof Error ? err.message : "Save failed");
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (r: LoyaltyReward) => {
    setBusyId(r.id);
    setError("");
    try {
      await api.updateLoyaltyReward(r.id, { is_active: !r.is_active });
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Update failed");
    } finally {
      setBusyId(null);
    }
  };

  const deactivate = async (r: LoyaltyReward) => {
    if (!window.confirm(`Make “${r.title}” unclaimable for guests?`)) return;
    setBusyId(r.id);
    setError("");
    try {
      await api.deleteLoyaltyReward(r.id);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Deactivate failed");
    } finally {
      setBusyId(null);
    }
  };

  if (!canManage) {
    return (
      <div className="p-8 text-sm text-[#806D63]">
        Only owners and admins can manage loyalty rewards.
      </div>
    );
  }

  const inputClass =
    "mt-1.5 w-full min-w-0 max-w-full rounded-xl border border-[#E9DED5] bg-[#FFFCF7] px-3 py-2.5 text-sm text-[#2B1A15] outline-none transition focus:border-[#D9A51C] focus:ring-2 focus:ring-[#D9A51C]/20";

  return (
    <div className="relative mx-auto max-w-5xl space-y-6 overflow-hidden p-6 md:p-8">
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
            <Gift className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-2xl font-black tracking-tight text-[#2B1A15]">
              Rewards
            </h1>
            <p className="mt-1 text-sm text-[#806D63]">
              Set free meals and treats guests can claim with loyalty points.
              Claimable rewards stay in brand colors; unclaimable ones show grey.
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
            onClick={openCreate}
            className="inline-flex items-center gap-2 rounded-xl bg-[#3A2018] px-4 py-2.5 text-sm font-bold text-white shadow-lg shadow-[#3A2018]/25"
          >
            <Plus className="h-4 w-4 text-[#D9A51C]" />
            New reward
          </button>
        </div>
      </motion.div>

      <div className="relative grid grid-cols-3 gap-2">
        {[
          { key: "all", label: "Total", value: counts.total },
          { key: "claimable", label: "Claimable", value: counts.claimable },
          {
            key: "unclaimable",
            label: "Unclaimable",
            value: counts.unclaimable,
          },
        ].map((c) => {
          const active = statusFilter === c.key;
          return (
            <button
              key={c.key}
              type="button"
              onClick={() =>
                setStatusFilter((prev) => (prev === c.key ? "all" : c.key))
              }
              className={cn(
                "rounded-2xl border px-3 py-3 text-left transition",
                active
                  ? "border-[#3A2018] bg-[#3A2018] text-white shadow-md"
                  : "border-[#E9DED5] bg-white/90 text-[#2B1A15] shadow-sm hover:border-[#D9A51C]/50"
              )}
            >
              <div className="text-[10px] font-bold tracking-wider uppercase opacity-80">
                {c.label}
              </div>
              <div className="text-xl font-black tabular-nums">{c.value}</div>
            </button>
          );
        })}
      </div>

      <div className="relative flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative min-w-0 flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#806D63]" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search by title, description, or menu item…"
            className="w-full rounded-2xl border border-[#E9DED5] bg-white/90 py-3 pr-3 pl-10 text-sm shadow-sm outline-none transition focus:border-[#D9A51C] focus:ring-2 focus:ring-[#D9A51C]/20"
          />
        </div>
        <div className="w-full sm:w-52">
          <StyledSelect
            value={statusFilter}
            onChange={setStatusFilter}
            options={STATUS_OPTIONS}
          />
        </div>
      </div>

      {error ? (
        <p className="text-sm font-medium text-[#D9362B]">{error}</p>
      ) : null}

      <div className="relative overflow-hidden rounded-3xl border border-[#E9DED5] bg-white shadow-[0_12px_40px_rgba(58,32,24,0.06)]">
        <div className="flex items-center justify-between border-b border-[#E9DED5] bg-[#FFFCF7]/80 px-5 py-3.5">
          <div className="text-xs font-bold tracking-wider text-[#806D63] uppercase">
            Loyalty rewards
            <span className="ml-2 rounded-full bg-[#F5EDE4] px-2 py-0.5 text-[10px] font-black text-[#3A2018]">
              {filtered.length}
            </span>
          </div>
          <p className="hidden text-[11px] text-[#806D63] sm:block">
            Points to claim · enable/disable · deactivate
          </p>
        </div>

        {loading ? (
          <div className="space-y-3 p-5">
            {[0, 1, 2].map((i) => (
              <div
                key={i}
                className="h-20 animate-pulse rounded-2xl bg-[#F5EDE4]"
              />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center gap-3 px-6 py-16 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#F5EDE4] text-[#806D63]">
              <Gift className="h-6 w-6" />
            </div>
            <p className="text-sm font-semibold text-[#2B1A15]">
              No rewards yet
            </p>
            <p className="max-w-sm text-xs text-[#806D63]">
              Add a free drink or meal and set how many loyalty points guests
              need to claim it in the app.
            </p>
            <button
              type="button"
              onClick={openCreate}
              className="mt-1 inline-flex items-center gap-2 rounded-xl bg-[#3A2018] px-4 py-2.5 text-sm font-bold text-white"
            >
              <Plus className="h-4 w-4" />
              New reward
            </button>
          </div>
        ) : (
          <ul className="divide-y divide-[#E9DED5]">
            <AnimatePresence initial={false}>
              {filtered.map((r) => {
                const claimable = r.is_active;
                const img = mediaUrl(r.image_url) || r.image_url;
                return (
                  <motion.li
                    key={r.id}
                    layout
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    className={cn(
                      "flex flex-col gap-3 px-5 py-4 transition sm:flex-row sm:items-center sm:justify-between",
                      !claimable && "bg-[#F3F1EF] opacity-75 grayscale"
                    )}
                  >
                    <div className="flex min-w-0 flex-1 items-start gap-3">
                      <div
                        className={cn(
                          "flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-2xl border",
                          claimable
                            ? "border-[#E9DED5] bg-[#F5EDE4] text-[#D9A51C]"
                            : "border-[#D4D0CC] bg-[#E8E6E4] text-[#9A9590]"
                        )}
                      >
                        {img ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={img}
                            alt=""
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <Sparkles className="h-5 w-5" />
                        )}
                      </div>
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={cn(
                              "text-sm font-black",
                              claimable ? "text-[#2B1A15]" : "text-[#6B6763]"
                            )}
                          >
                            {r.title}
                          </span>
                          <span
                            className={cn(
                              "rounded-lg px-2 py-1 text-[10px] font-bold",
                              claimable
                                ? "bg-[#4D8A35]/15 text-[#4D8A35]"
                                : "bg-[#9A9590]/20 text-[#6B6763]"
                            )}
                          >
                            {claimable ? "Claimable" : "Unclaimable"}
                          </span>
                          <span
                            className={cn(
                              "rounded-lg px-2.5 py-1 text-[11px] font-black tabular-nums",
                              claimable
                                ? "bg-[#3A2018] text-[#D9A51C]"
                                : "bg-[#9A9590] text-white"
                            )}
                          >
                            {r.points_cost} pts
                          </span>
                        </div>
                        {r.description ? (
                          <p
                            className={cn(
                              "truncate text-sm",
                              claimable ? "text-[#806D63]" : "text-[#9A9590]"
                            )}
                          >
                            {r.description}
                          </p>
                        ) : null}
                        <p
                          className={cn(
                            "text-[11px]",
                            claimable ? "text-[#806D63]" : "text-[#9A9590]"
                          )}
                        >
                          {r.menu_item_name
                            ? `Menu item: ${r.menu_item_name}${
                                r.menu_item_price != null
                                  ? ` · Rs. ${Number(r.menu_item_price).toLocaleString()}`
                                  : ""
                              }`
                            : "No menu item linked"}
                        </p>
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        disabled={busyId === r.id}
                        onClick={() => openEdit(r)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-[#E9DED5] px-2.5 py-1.5 text-xs font-semibold text-[#3A2018] disabled:opacity-60"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        Edit
                      </button>
                      <button
                        type="button"
                        disabled={busyId === r.id}
                        onClick={() => void toggleActive(r)}
                        className="rounded-lg border border-[#E9DED5] px-2.5 py-1.5 text-xs font-semibold disabled:opacity-60"
                      >
                        {claimable ? "Make unclaimable" : "Make claimable"}
                      </button>
                      {claimable ? (
                        <button
                          type="button"
                          disabled={busyId === r.id}
                          onClick={() => void deactivate(r)}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-[#E9DED5] px-2.5 py-1.5 text-xs font-semibold text-[#D9362B] disabled:opacity-60"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Deactivate
                        </button>
                      ) : null}
                    </div>
                  </motion.li>
                );
              })}
            </AnimatePresence>
          </ul>
        )}
      </div>

      <AnimatedModal
        open={modalOpen}
        onClose={closeModal}
        sheetOnMobile
        labelledBy="reward-modal-title"
        zIndexClassName="z-[80]"
        panelClassName="flex max-h-[min(92vh,820px)] max-w-2xl flex-col rounded-t-3xl border border-[#E9DED5] bg-white sm:rounded-3xl"
      >
        <div className="shrink-0 border-b border-[#E9DED5] bg-white px-5 py-4">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h2
                id="reward-modal-title"
                className="text-lg font-black tracking-tight text-[#2B1A15]"
              >
                {editing ? "Edit reward" : "New reward"}
              </h2>
              <p className="mt-1 text-xs text-[#806D63]">
                Pick a menu item, then set how many loyalty points guests need
                to claim it.
              </p>
            </div>
            <button
              type="button"
              onClick={closeModal}
              className="shrink-0 rounded-xl border border-[#E9DED5] p-2 text-[#806D63] transition hover:bg-[#F5EDE4] hover:text-[#3A2018]"
              aria-label="Close"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
        <form
          onSubmit={save}
          className="flex min-h-0 flex-1 flex-col overflow-hidden"
        >
          <div className="space-y-3 overflow-y-auto px-5 py-4">
            {modalError ? (
              <p className="rounded-xl bg-[#D9362B]/10 px-3 py-2 text-xs font-semibold text-[#D9362B]">
                {modalError}
              </p>
            ) : null}

            <div>
              <div className="mb-2 flex items-center justify-between gap-2">
                <p className="text-xs font-semibold text-[#806D63]">
                  Menu item
                </p>
                <span className="text-[10px] font-bold text-[#806D63]">
                  {selectableMenu.length} items
                </span>
              </div>
              <div className="relative mb-3">
                <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#806D63]" />
                <input
                  value={menuSearch}
                  onChange={(e) => setMenuSearch(e.target.value)}
                  placeholder="Search menu by name or description…"
                  className="w-full rounded-xl border border-[#E9DED5] bg-[#FFFCF7] py-2.5 pr-3 pl-10 text-sm outline-none transition focus:border-[#D9A51C] focus:ring-2 focus:ring-[#D9A51C]/20"
                />
              </div>

              {selectableMenu.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-[#E9DED5] bg-[#FFFCF7] px-4 py-10 text-center text-xs text-[#806D63]">
                  No menu items found. Add dishes under Menu first.
                </div>
              ) : (
                <div className="grid max-h-[280px] gap-2 overflow-y-auto pr-1 sm:grid-cols-2">
                  {selectableMenu.map((item) => {
                    const selected = form.menu_item_id === String(item.id);
                    const img = mediaUrl(item.image_url) || item.image_url;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => selectMenuItem(item.id)}
                        className={cn(
                          "flex gap-3 rounded-2xl border p-2.5 text-left transition",
                          selected
                            ? "border-[#3A2018] bg-[#3A2018]/5 ring-2 ring-[#D9A51C]/40"
                            : "border-[#E9DED5] bg-white hover:border-[#D9A51C]/60"
                        )}
                      >
                        <div className="h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-[#F5EDE4]">
                          {img ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={img}
                              alt=""
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <div className="flex h-full w-full items-center justify-center text-[#D9A51C]">
                              <Sparkles className="h-5 w-5" />
                            </div>
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="truncate text-sm font-black text-[#2B1A15]">
                            {item.name}
                          </div>
                          <p className="mt-0.5 line-clamp-2 text-[11px] leading-4 text-[#806D63]">
                            {item.description?.trim() || "No description"}
                          </p>
                          <p className="mt-1 text-[11px] font-bold text-[#3A2018]">
                            Rs. {Number(item.price).toLocaleString()}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {selectedMenuItem ? (
              <div className="rounded-2xl border border-[#E9DED5] bg-[#FFFCF7] px-3 py-2.5 text-xs text-[#806D63]">
                Selected:{" "}
                <span className="font-black text-[#2B1A15]">
                  {selectedMenuItem.name}
                </span>
                {" · "}
                redeem creates a free pickup order for this item.
              </div>
            ) : null}

            <label className="block text-xs font-semibold text-[#806D63]">
              Points to claim
              <input
                type="number"
                min={1}
                className={inputClass}
                value={form.points_cost}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, points_cost: e.target.value }))
                }
                placeholder="e.g. 50"
                required
              />
            </label>

            <label className="flex items-center gap-2 text-sm font-semibold text-[#2B1A15]">
              <input
                type="checkbox"
                checked={form.is_active}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, is_active: e.target.checked }))
                }
                className="h-4 w-4 rounded border-[#E9DED5] text-[#3A2018] focus:ring-[#D9A51C]"
              />
              Claimable for guests
            </label>
          </div>

          <div className="flex shrink-0 justify-end gap-2 border-t border-[#E9DED5] px-5 py-4">
            <button
              type="button"
              onClick={closeModal}
              className="rounded-xl border border-[#E9DED5] px-4 py-2.5 text-sm font-semibold text-[#3A2018]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving || !form.menu_item_id}
              className="rounded-xl bg-[#3A2018] px-4 py-2.5 text-sm font-bold text-white disabled:opacity-60"
            >
              {saving ? "Saving…" : editing ? "Save changes" : "Create reward"}
            </button>
          </div>
        </form>
      </AnimatedModal>
    </div>
  );
}
