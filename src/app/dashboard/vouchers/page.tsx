"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  Pencil,
  Plus,
  RefreshCw,
  Search,
  TicketPercent,
  Trash2,
  X,
} from "lucide-react";
import { api } from "@/lib/api";
import type { Voucher, VoucherDiscountType, VoucherWritePayload } from "@/types";
import { useRestaurant } from "@/lib/store";
import { StyledSelect } from "@/components/ui/styled-select";
import { AnimatedModal } from "@/components/ui/AnimatedModal";
import { cn } from "@/lib/utils";

const EASE = [0.22, 1, 0.36, 1] as const;

const DISCOUNT_OPTIONS = [
  { value: "fixed", label: "Fixed amount (Rs.)" },
  { value: "percent", label: "Percent off (%)" },
];

const STATUS_OPTIONS = [
  { value: "all", label: "All statuses" },
  { value: "active", label: "Active" },
  { value: "inactive", label: "Inactive" },
];

type FormState = {
  code: string;
  description: string;
  discount_type: VoucherDiscountType;
  discount_value: string;
  max_discount: string;
  min_subtotal: string;
  max_uses: string;
  is_active: boolean;
  allow_guests: boolean;
  allow_customers: boolean;
  valid_from: string;
  valid_until: string;
};

const emptyForm = (): FormState => ({
  code: "",
  description: "",
  discount_type: "fixed",
  discount_value: "",
  max_discount: "",
  min_subtotal: "0",
  max_uses: "",
  is_active: true,
  allow_guests: true,
  allow_customers: true,
  valid_from: "",
  valid_until: "",
});

function money(n: number | string | null | undefined) {
  const v = Number(n ?? 0);
  if (Number.isNaN(v)) return "—";
  return `Rs. ${v.toLocaleString(undefined, { maximumFractionDigits: 2 })}`;
}

function toLocalInput(iso: string | null | undefined) {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function fromLocalInput(value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed) return null;
  const d = new Date(trimmed);
  if (Number.isNaN(d.getTime())) return null;
  return d.toISOString();
}

function formatRange(from: string | null, until: string | null) {
  const fmt = (iso: string | null) => {
    if (!iso) return null;
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return null;
    return d.toLocaleString(undefined, {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };
  const a = fmt(from);
  const b = fmt(until);
  if (!a && !b) return "No expiry";
  if (a && b) return `${a} → ${b}`;
  if (a) return `From ${a}`;
  return `Until ${b}`;
}

function formatVoucherApiError(e: unknown, fallback: string) {
  const msg = e instanceof Error ? e.message : fallback;
  if (/no restaurant matches/i.test(msg)) {
    return "Voucher API is missing on the backend. Redeploy the API server, then refresh.";
  }
  if (/api error:\s*500|relation .*voucher|no such table/i.test(msg)) {
    return "Voucher tables may be missing. Run migrations on the API server, then refresh.";
  }
  return msg || fallback;
}

function formFromVoucher(v: Voucher): FormState {
  return {
    code: v.code,
    description: v.description || "",
    discount_type: v.discount_type,
    discount_value: String(v.discount_value ?? ""),
    max_discount:
      v.max_discount == null || v.max_discount === ""
        ? ""
        : String(v.max_discount),
    min_subtotal: String(v.min_subtotal ?? "0"),
    max_uses: v.max_uses == null ? "" : String(v.max_uses),
    is_active: v.is_active,
    allow_guests: v.allow_guests !== false,
    allow_customers: v.allow_customers !== false,
    valid_from: toLocalInput(v.valid_from),
    valid_until: toLocalInput(v.valid_until),
  };
}

function payloadFromForm(form: FormState): VoucherWritePayload {
  const discount_value = Number(form.discount_value);
  const min_subtotal = Number(form.min_subtotal || 0);
  const max_discountRaw = form.max_discount.trim();
  const max_usesRaw = form.max_uses.trim();
  return {
    code: form.code.trim().toUpperCase(),
    description: form.description.trim(),
    discount_type: form.discount_type,
    discount_value,
    max_discount:
      form.discount_type === "percent" && max_discountRaw
        ? Number(max_discountRaw)
        : null,
    min_subtotal: Number.isFinite(min_subtotal) ? min_subtotal : 0,
    max_uses: max_usesRaw ? Number(max_usesRaw) : null,
    is_active: form.is_active,
    allow_guests: form.allow_guests,
    allow_customers: form.allow_customers,
    valid_from: fromLocalInput(form.valid_from),
    valid_until: fromLocalInput(form.valid_until),
  };
}

function audienceLabel(v: Voucher) {
  const guests = v.allow_guests !== false;
  const customers = v.allow_customers !== false;
  if (guests && customers) return "Guests & customers";
  if (customers) return "Customers only";
  if (guests) return "Guests only";
  return "No audience";
}

export default function VouchersPage() {
  const { user } = useRestaurant();
  const [vouchers, setVouchers] = useState<Voucher[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [modalError, setModalError] = useState("");
  const [q, setQ] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Voucher | null>(null);
  const [form, setForm] = useState<FormState>(emptyForm);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<number | null>(null);

  const canManage =
    user?.role === "owner" || user?.role === "admin" || user?.isPlatformAdmin;

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = (await api.listVouchers()) as Voucher[];
      setVouchers(Array.isArray(data) ? data : []);
    } catch (e) {
      setError(formatVoucherApiError(e, "Failed to load vouchers"));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!canManage) return;
    let cancelled = false;
    void (async () => {
      try {
        const data = (await api.listVouchers()) as Voucher[];
        if (cancelled) return;
        setVouchers(Array.isArray(data) ? data : []);
        setError("");
      } catch (e) {
        if (!cancelled)
          setError(formatVoucherApiError(e, "Failed to load vouchers"));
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
    return vouchers.filter((v) => {
      if (statusFilter === "active" && !v.is_active) return false;
      if (statusFilter === "inactive" && v.is_active) return false;
      if (!term) return true;
      return (
        v.code.toLowerCase().includes(term) ||
        (v.description || "").toLowerCase().includes(term)
      );
    });
  }, [vouchers, q, statusFilter]);

  const counts = useMemo(() => {
    let active = 0;
    let inactive = 0;
    for (const v of vouchers) {
      if (v.is_active) active += 1;
      else inactive += 1;
    }
    return { total: vouchers.length, active, inactive };
  }, [vouchers]);

  const openCreate = () => {
    setEditing(null);
    setForm(emptyForm());
    setModalError("");
    setModalOpen(true);
  };

  const openEdit = (v: Voucher) => {
    setEditing(v);
    setForm(formFromVoucher(v));
    setModalError("");
    setModalOpen(true);
  };

  const closeModal = () => {
    setModalOpen(false);
    setModalError("");
    setEditing(null);
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setModalError("");
    const payload = payloadFromForm(form);
    if (!payload.code) {
      setModalError("Code is required.");
      return;
    }
    if (!payload.discount_value || payload.discount_value <= 0) {
      setModalError("Enter a valid discount value.");
      return;
    }
    if (
      payload.discount_type === "percent" &&
      (payload.discount_value as number) > 100
    ) {
      setModalError("Percent discount cannot exceed 100.");
      return;
    }
    if (!payload.allow_guests && !payload.allow_customers) {
      setModalError("Enable Guests, Customers, or both.");
      return;
    }
    setSaving(true);
    try {
      if (editing) {
        await api.updateVoucher(editing.id, payload);
      } else {
        await api.createVoucher({
          code: payload.code!,
          description: payload.description,
          discount_type: payload.discount_type!,
          discount_value: payload.discount_value!,
          max_discount: payload.max_discount,
          min_subtotal: payload.min_subtotal,
          max_uses: payload.max_uses,
          is_active: payload.is_active,
          allow_guests: payload.allow_guests,
          allow_customers: payload.allow_customers,
          valid_from: payload.valid_from,
          valid_until: payload.valid_until,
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

  const toggleActive = async (v: Voucher) => {
    setBusyId(v.id);
    setError("");
    try {
      await api.updateVoucher(v.id, { is_active: !v.is_active });
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Update failed");
    } finally {
      setBusyId(null);
    }
  };

  const remove = async (v: Voucher) => {
    if (!window.confirm(`Delete voucher ${v.code}? This cannot be undone.`))
      return;
    setBusyId(v.id);
    setError("");
    try {
      await api.deleteVoucher(v.id);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Delete failed");
    } finally {
      setBusyId(null);
    }
  };

  if (!canManage) {
    return (
      <div className="p-8 text-sm text-[#806D63]">
        Only owners and admins can manage vouchers.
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
            <TicketPercent className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-2xl font-black tracking-tight text-[#2B1A15]">
              Vouchers
            </h1>
            <p className="mt-1 text-sm text-[#806D63]">
              Create promo codes customers can apply at checkout on web and app.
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
            New voucher
          </button>
        </div>
      </motion.div>

      <div className="relative grid grid-cols-3 gap-2">
        {[
          { key: "all", label: "Total", value: counts.total },
          { key: "active", label: "Active", value: counts.active },
          { key: "inactive", label: "Inactive", value: counts.inactive },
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
            placeholder="Search by code or description…"
            className="w-full rounded-2xl border border-[#E9DED5] bg-white/90 py-3 pr-3 pl-10 text-sm shadow-sm outline-none transition focus:border-[#D9A51C] focus:ring-2 focus:ring-[#D9A51C]/20"
          />
        </div>
        <div className="w-full sm:w-48">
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
            Promo codes
            <span className="ml-2 rounded-full bg-[#F5EDE4] px-2 py-0.5 text-[10px] font-black text-[#3A2018]">
              {filtered.length}
            </span>
          </div>
          <p className="hidden text-[11px] text-[#806D63] sm:block">
            Edit · enable/disable · delete
          </p>
        </div>

        {loading ? (
          <div className="space-y-3 p-5">
            {[0, 1, 2].map((i) => (
              <div
                key={i}
                className="h-16 animate-pulse rounded-2xl bg-[#F5EDE4]"
              />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center gap-3 px-6 py-16 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#F5EDE4] text-[#806D63]">
              <TicketPercent className="h-6 w-6" />
            </div>
            <p className="text-sm font-semibold text-[#2B1A15]">
              No vouchers yet
            </p>
            <p className="max-w-sm text-xs text-[#806D63]">
              Create a code like FOODIE20 — customers redeem it on mobile checkout.
            </p>
            <button
              type="button"
              onClick={openCreate}
              className="mt-1 inline-flex items-center gap-2 rounded-xl bg-[#3A2018] px-4 py-2.5 text-sm font-bold text-white"
            >
              <Plus className="h-4 w-4" />
              New voucher
            </button>
          </div>
        ) : (
          <ul className="divide-y divide-[#E9DED5]">
            <AnimatePresence initial={false}>
              {filtered.map((v) => (
                <motion.li
                  key={v.id}
                  layout
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-lg bg-[#3A2018] px-2.5 py-1 font-mono text-sm font-black tracking-wide text-white">
                        {v.code}
                      </span>
                      <span
                        className={cn(
                          "rounded-lg px-2 py-1 text-[10px] font-bold",
                          v.is_active
                            ? "bg-[#4D8A35]/15 text-[#4D8A35]"
                            : "bg-[#D9362B]/10 text-[#D9362B]"
                        )}
                      >
                        {v.is_active ? "Active" : "Inactive"}
                      </span>
                      <span className="rounded-lg bg-[#F5EDE4] px-2 py-1 text-[10px] font-bold text-[#806D63]">
                        {v.discount_type === "percent"
                          ? `${Number(v.discount_value)}% off`
                          : `${money(v.discount_value)} off`}
                      </span>
                      <span className="rounded-lg bg-[#D9A51C]/15 px-2 py-1 text-[10px] font-bold text-[#8A6A10]">
                        {audienceLabel(v)}
                      </span>
                    </div>
                    {v.description ? (
                      <p className="truncate text-sm text-[#806D63]">
                        {v.description}
                      </p>
                    ) : null}
                    <p className="text-[11px] text-[#806D63]">
                      Uses {v.uses_count}
                      {v.max_uses != null ? ` / ${v.max_uses}` : " · unlimited"}
                      {" · "}
                      Min order {money(v.min_subtotal)}
                      {" · "}
                      {formatRange(v.valid_from, v.valid_until)}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={busyId === v.id}
                      onClick={() => openEdit(v)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#E9DED5] px-2.5 py-1.5 text-xs font-semibold text-[#3A2018]"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      Edit
                    </button>
                    <button
                      type="button"
                      disabled={busyId === v.id}
                      onClick={() => void toggleActive(v)}
                      className="rounded-lg border border-[#E9DED5] px-2.5 py-1.5 text-xs font-semibold"
                    >
                      {v.is_active ? "Disable" : "Enable"}
                    </button>
                    <button
                      type="button"
                      disabled={busyId === v.id}
                      onClick={() => void remove(v)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#E9DED5] px-2.5 py-1.5 text-xs font-semibold text-[#D9362B]"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Delete
                    </button>
                  </div>
                </motion.li>
              ))}
            </AnimatePresence>
          </ul>
        )}
      </div>

      <AnimatedModal
        open={modalOpen}
        onClose={closeModal}
        sheetOnMobile
        labelledBy="voucher-modal-title"
        zIndexClassName="z-[80]"
        panelClassName="flex max-h-[min(92vh,720px)] max-w-xl flex-col rounded-t-3xl border border-[#E9DED5] bg-white sm:rounded-3xl"
      >
        <div className="shrink-0 border-b border-[#E9DED5] bg-white px-5 py-4">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h2
                id="voucher-modal-title"
                className="text-lg font-black tracking-tight text-[#2B1A15]"
              >
                {editing ? "Edit voucher" : "New voucher"}
              </h2>
              <p className="mt-1 text-xs text-[#806D63]">
                Codes are unique per restaurant and applied at checkout.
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
          className="min-h-0 flex-1 space-y-4 overflow-y-auto p-5"
        >
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="block min-w-0 text-xs font-semibold text-[#806D63]">
              Code
              <input
                className={cn(inputClass, "font-mono uppercase")}
                value={form.code}
                onChange={(e) =>
                  setForm((f) => ({
                    ...f,
                    code: e.target.value.toUpperCase().replace(/\s/g, ""),
                  }))
                }
                placeholder="FOODIE20"
                required
                autoFocus
              />
            </label>
            <label className="block min-w-0 text-xs font-semibold text-[#806D63]">
              Discount type
              <StyledSelect
                className="mt-1.5"
                value={form.discount_type}
                onChange={(v) =>
                  setForm((f) => ({
                    ...f,
                    discount_type: v as VoucherDiscountType,
                  }))
                }
                options={DISCOUNT_OPTIONS}
                aria-label="Discount type"
              />
            </label>
            <label className="block min-w-0 text-xs font-semibold text-[#806D63]">
              {form.discount_type === "percent"
                ? "Percent off"
                : "Amount off (Rs.)"}
              <input
                type="number"
                min={0.01}
                step="0.01"
                max={form.discount_type === "percent" ? 100 : undefined}
                className={inputClass}
                value={form.discount_value}
                onChange={(e) =>
                  setForm((f) => ({ ...f, discount_value: e.target.value }))
                }
                required
              />
            </label>
            {form.discount_type === "percent" ? (
              <label className="block min-w-0 text-xs font-semibold text-[#806D63]">
                Max discount cap (Rs., optional)
                <input
                  type="number"
                  min={0.01}
                  step="0.01"
                  className={inputClass}
                  value={form.max_discount}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, max_discount: e.target.value }))
                  }
                  placeholder="e.g. 500"
                />
              </label>
            ) : null}
            <label className="block min-w-0 text-xs font-semibold text-[#806D63]">
              Min order (Rs.)
              <input
                type="number"
                min={0}
                step="0.01"
                className={inputClass}
                value={form.min_subtotal}
                onChange={(e) =>
                  setForm((f) => ({ ...f, min_subtotal: e.target.value }))
                }
              />
            </label>
            <label className="block min-w-0 text-xs font-semibold text-[#806D63]">
              Max uses (blank = unlimited)
              <input
                type="number"
                min={1}
                step={1}
                className={inputClass}
                value={form.max_uses}
                onChange={(e) =>
                  setForm((f) => ({ ...f, max_uses: e.target.value }))
                }
                placeholder="Unlimited"
              />
            </label>
            <label className="block min-w-0 text-xs font-semibold text-[#806D63] sm:col-span-2">
              Description
              <input
                className={inputClass}
                value={form.description}
                onChange={(e) =>
                  setForm((f) => ({ ...f, description: e.target.value }))
                }
                placeholder="Shown when voucher applies"
                maxLength={200}
              />
            </label>
            <label className="block min-w-0 text-xs font-semibold text-[#806D63]">
              Valid from
              <input
                type="datetime-local"
                className={inputClass}
                value={form.valid_from}
                onChange={(e) =>
                  setForm((f) => ({ ...f, valid_from: e.target.value }))
                }
              />
            </label>
            <label className="block min-w-0 text-xs font-semibold text-[#806D63]">
              Valid until
              <input
                type="datetime-local"
                className={inputClass}
                value={form.valid_until}
                onChange={(e) =>
                  setForm((f) => ({ ...f, valid_until: e.target.value }))
                }
              />
            </label>
          </div>

          <div className="space-y-3 rounded-2xl border border-[#E9DED5] bg-[#FFFCF7] px-4 py-3">
            <p className="text-[10px] font-semibold tracking-[0.14em] text-[#806D63] uppercase">
              Who can redeem
            </p>
            <div className="flex flex-wrap gap-4">
              <label className="flex items-center gap-2 text-sm font-semibold text-[#3A2018]">
                <input
                  type="checkbox"
                  checked={form.allow_guests}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, allow_guests: e.target.checked }))
                  }
                  className="h-4 w-4 rounded border-[#E9DED5]"
                />
                Guests
              </label>
              <label className="flex items-center gap-2 text-sm font-semibold text-[#3A2018]">
                <input
                  type="checkbox"
                  checked={form.allow_customers}
                  onChange={(e) =>
                    setForm((f) => ({
                      ...f,
                      allow_customers: e.target.checked,
                    }))
                  }
                  className="h-4 w-4 rounded border-[#E9DED5]"
                />
                Customers
              </label>
            </div>
            <p className="text-xs text-[#806D63]">
              Guests = checkout without a real account. Customers = signed-in
              accounts. Enable both to show the code to everyone.
            </p>
          </div>

          <label className="flex items-center gap-2 text-sm font-semibold text-[#3A2018]">
            <input
              type="checkbox"
              checked={form.is_active}
              onChange={(e) =>
                setForm((f) => ({ ...f, is_active: e.target.checked }))
              }
              className="h-4 w-4 rounded border-[#E9DED5]"
            />
            Active
          </label>

          {modalError ? (
            <p className="text-sm font-medium text-[#D9362B]">{modalError}</p>
          ) : null}

          <div className="flex flex-wrap justify-end gap-2 border-t border-[#E9DED5] pt-4">
            <button
              type="button"
              onClick={closeModal}
              className="rounded-xl border border-[#E9DED5] px-4 py-2.5 text-sm font-semibold text-[#806D63]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-[#3A2018] px-5 py-2.5 text-sm font-bold text-white disabled:opacity-60"
            >
              {saving ? "Saving…" : editing ? "Save changes" : "Create voucher"}
            </button>
          </div>
        </form>
      </AnimatedModal>
    </div>
  );
}
