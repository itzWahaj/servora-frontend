"use client";

import React, { useEffect, useRef, useState } from "react";
import { CreditCard, Save, Wallet } from "lucide-react";
import { PasswordInput } from "@/components/ui/password-input";
import type { RestaurantPaymentSettings } from "@/lib/payment-types";

type Props = {
  /** Stable restaurant id/slug — reload only when this changes */
  restaurantKey: string | number;
  load: () => Promise<RestaurantPaymentSettings>;
  save: (
    data: Record<string, unknown>
  ) => Promise<RestaurantPaymentSettings>;
  title?: string;
  description?: string;
};

const empty: RestaurantPaymentSettings = {
  jazzcash_enabled: false,
  jazzcash_merchant_id: "",
  jazzcash_password_masked: "",
  jazzcash_integrity_salt_masked: "",
  jazzcash_configured: false,
  easypaisa_enabled: false,
  easypaisa_store_id: "",
  easypaisa_hash_key_masked: "",
  easypaisa_configured: false,
  jazzcash_transfer_enabled: false,
  jazzcash_account_number: "",
  jazzcash_account_title: "",
  jazzcash_transfer_configured: false,
  easypaisa_transfer_enabled: false,
  easypaisa_account_number: "",
  easypaisa_account_title: "",
  easypaisa_transfer_configured: false,
  available_methods: ["cod"],
};

type FormState = {
  jazzcash_enabled: boolean;
  jazzcash_merchant_id: string;
  jazzcash_password: string;
  jazzcash_integrity_salt: string;
  easypaisa_enabled: boolean;
  easypaisa_store_id: string;
  easypaisa_hash_key: string;
  jazzcash_transfer_enabled: boolean;
  jazzcash_account_number: string;
  jazzcash_account_title: string;
  easypaisa_transfer_enabled: boolean;
  easypaisa_account_number: string;
  easypaisa_account_title: string;
};

function formFromRow(data: RestaurantPaymentSettings): FormState {
  return {
    jazzcash_enabled: Boolean(data.jazzcash_enabled),
    jazzcash_merchant_id: data.jazzcash_merchant_id || "",
    jazzcash_password: "",
    jazzcash_integrity_salt: "",
    easypaisa_enabled: Boolean(data.easypaisa_enabled),
    easypaisa_store_id: data.easypaisa_store_id || "",
    easypaisa_hash_key: "",
    jazzcash_transfer_enabled: Boolean(data.jazzcash_transfer_enabled),
    jazzcash_account_number: data.jazzcash_account_number || "",
    jazzcash_account_title: data.jazzcash_account_title || "",
    easypaisa_transfer_enabled: Boolean(data.easypaisa_transfer_enabled),
    easypaisa_account_number: data.easypaisa_account_number || "",
    easypaisa_account_title: data.easypaisa_account_title || "",
  };
}

export function PaymentSettingsCard({
  restaurantKey,
  load,
  save,
  title = "Online payments",
  description = "Merchant API credentials and/or wallet account numbers for this restaurant only. Leave API secrets blank to keep the current value. COD is always available.",
}: Props) {
  const [row, setRow] = useState<RestaurantPaymentSettings>(empty);
  const [initialLoading, setInitialLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [form, setForm] = useState<FormState>(formFromRow(empty));
  const loadRef = useRef(load);
  loadRef.current = load;

  useEffect(() => {
    let cancelled = false;
    setInitialLoading(true);
    setError(null);
    void (async () => {
      try {
        const data = await loadRef.current();
        if (cancelled) return;
        setRow(data);
        setForm(formFromRow(data));
      } catch (err) {
        if (cancelled) return;
        setError(err instanceof Error ? err.message : "Failed to load payments");
      } finally {
        if (!cancelled) setInitialLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [restaurantKey]);

  const onSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setSaved(false);
    try {
      const payload: Record<string, unknown> = {
        jazzcash_enabled: form.jazzcash_enabled,
        jazzcash_merchant_id: form.jazzcash_merchant_id.trim(),
        easypaisa_enabled: form.easypaisa_enabled,
        easypaisa_store_id: form.easypaisa_store_id.trim(),
        jazzcash_transfer_enabled: form.jazzcash_transfer_enabled,
        jazzcash_account_number: form.jazzcash_account_number.trim(),
        jazzcash_account_title: form.jazzcash_account_title.trim(),
        easypaisa_transfer_enabled: form.easypaisa_transfer_enabled,
        easypaisa_account_number: form.easypaisa_account_number.trim(),
        easypaisa_account_title: form.easypaisa_account_title.trim(),
      };
      if (form.jazzcash_password.trim()) {
        payload.jazzcash_password = form.jazzcash_password.trim();
      }
      if (form.jazzcash_integrity_salt.trim()) {
        payload.jazzcash_integrity_salt = form.jazzcash_integrity_salt.trim();
      }
      if (form.easypaisa_hash_key.trim()) {
        payload.easypaisa_hash_key = form.easypaisa_hash_key.trim();
      }
      const data = await save(payload);
      setRow(data);
      setForm(formFromRow(data));
      setSaved(true);
      window.setTimeout(() => setSaved(false), 2500);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Save failed");
    } finally {
      setSaving(false);
    }
  };

  const inputClass =
    "mt-1 w-full rounded-xl border border-[#E9DED5] bg-[#FFFCF7] px-3 py-2.5 text-sm font-medium text-[#2B1A15] focus:border-[#D9A51C] focus:outline-none";

  return (
    <form
      onSubmit={onSave}
      className="space-y-4 rounded-3xl border border-[#E9DED5] bg-white p-6 shadow-sm"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="flex items-center gap-2 text-sm font-bold text-[#3A2018]">
            <CreditCard className="h-4 w-4 text-[#D9A51C]" />
            {title}
          </h3>
          <p className="mt-1 text-xs text-[#806D63]">{description}</p>
        </div>
        {saved ? (
          <span className="text-xs font-bold text-[#4D8A35]">Saved</span>
        ) : null}
      </div>

      {initialLoading ? (
        <p className="text-sm text-[#806D63]">Loading payment settings…</p>
      ) : (
        <>
          <p className="text-[11px] font-semibold text-[#806D63]">
            Available at checkout:{" "}
            {(row.available_methods || ["cod"]).join(", ")}
          </p>

          <div className="space-y-3 rounded-2xl border border-[#E9DED5] bg-[#FFFCF7] p-4">
            <p className="text-[11px] font-bold uppercase tracking-wide text-[#806D63]">
              Merchant API (automatic)
            </p>
            <label className="flex items-center gap-2 text-xs font-bold text-[#3A2018]">
              <input
                type="checkbox"
                checked={form.jazzcash_enabled}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    jazzcash_enabled: e.target.checked,
                  }))
                }
              />
              Enable JazzCash API
              {row.jazzcash_configured ? (
                <span className="font-semibold text-[#4D8A35]">(configured)</span>
              ) : (
                <span className="font-semibold text-[#806D63]">(incomplete)</span>
              )}
            </label>
            <div className="grid gap-3 md:grid-cols-2">
              <label className="block text-xs font-semibold text-[#806D63]">
                Merchant ID
                <input
                  value={form.jazzcash_merchant_id}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      jazzcash_merchant_id: e.target.value,
                    }))
                  }
                  className={inputClass}
                  autoComplete="off"
                />
              </label>
              <PasswordInput
                label={`Password${row.jazzcash_password_masked ? ` (saved ${row.jazzcash_password_masked})` : ""}`}
                value={form.jazzcash_password}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    jazzcash_password: e.target.value,
                  }))
                }
                placeholder="Leave blank to keep"
                autoComplete="new-password"
              />
              <div className="md:col-span-2">
                <PasswordInput
                  label={`Integrity salt${row.jazzcash_integrity_salt_masked ? ` (saved ${row.jazzcash_integrity_salt_masked})` : ""}`}
                  value={form.jazzcash_integrity_salt}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      jazzcash_integrity_salt: e.target.value,
                    }))
                  }
                  placeholder="Leave blank to keep"
                  autoComplete="new-password"
                />
              </div>
            </div>
          </div>

          <div className="space-y-3 rounded-2xl border border-[#E9DED5] bg-[#FFFCF7] p-4">
            <label className="flex items-center gap-2 text-xs font-bold text-[#3A2018]">
              <input
                type="checkbox"
                checked={form.easypaisa_enabled}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    easypaisa_enabled: e.target.checked,
                  }))
                }
              />
              Enable EasyPaisa API
              {row.easypaisa_configured ? (
                <span className="font-semibold text-[#4D8A35]">(configured)</span>
              ) : (
                <span className="font-semibold text-[#806D63]">(incomplete)</span>
              )}
            </label>
            <div className="grid gap-3 md:grid-cols-2">
              <label className="block text-xs font-semibold text-[#806D63]">
                Store ID
                <input
                  value={form.easypaisa_store_id}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      easypaisa_store_id: e.target.value,
                    }))
                  }
                  className={inputClass}
                  autoComplete="off"
                />
              </label>
              <PasswordInput
                label={`Hash key${row.easypaisa_hash_key_masked ? ` (saved ${row.easypaisa_hash_key_masked})` : ""}`}
                value={form.easypaisa_hash_key}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    easypaisa_hash_key: e.target.value,
                  }))
                }
                placeholder="Leave blank to keep"
                autoComplete="new-password"
              />
            </div>
          </div>

          <div className="space-y-3 rounded-2xl border border-[#E9DED5] bg-[#FFFCF7] p-4">
            <p className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wide text-[#806D63]">
              <Wallet className="h-3.5 w-3.5 text-[#D9A51C]" />
              Manual wallet transfer
            </p>
            <p className="text-[11px] text-[#806D63]">
              Customers send money to your JazzCash / EasyPaisa number. Staff
              confirms payment after checking the transfer (and optional
              screenshot).
            </p>

            <label className="flex items-center gap-2 text-xs font-bold text-[#3A2018]">
              <input
                type="checkbox"
                checked={form.jazzcash_transfer_enabled}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    jazzcash_transfer_enabled: e.target.checked,
                  }))
                }
              />
              Enable JazzCash transfer
              {row.jazzcash_transfer_configured ? (
                <span className="font-semibold text-[#4D8A35]">(ready)</span>
              ) : (
                <span className="font-semibold text-[#806D63]">
                  (needs account number)
                </span>
              )}
            </label>
            <div className="grid gap-3 md:grid-cols-2">
              <label className="block text-xs font-semibold text-[#806D63]">
                JazzCash account / mobile number
                <input
                  value={form.jazzcash_account_number}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      jazzcash_account_number: e.target.value,
                    }))
                  }
                  className={inputClass}
                  placeholder="03XXXXXXXXX"
                  autoComplete="off"
                />
              </label>
              <label className="block text-xs font-semibold text-[#806D63]">
                Account title
                <input
                  value={form.jazzcash_account_title}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      jazzcash_account_title: e.target.value,
                    }))
                  }
                  className={inputClass}
                  placeholder="Restaurant name on JazzCash"
                  autoComplete="off"
                />
              </label>
            </div>

            <label className="mt-2 flex items-center gap-2 text-xs font-bold text-[#3A2018]">
              <input
                type="checkbox"
                checked={form.easypaisa_transfer_enabled}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    easypaisa_transfer_enabled: e.target.checked,
                  }))
                }
              />
              Enable EasyPaisa transfer
              {row.easypaisa_transfer_configured ? (
                <span className="font-semibold text-[#4D8A35]">(ready)</span>
              ) : (
                <span className="font-semibold text-[#806D63]">
                  (needs account number)
                </span>
              )}
            </label>
            <div className="grid gap-3 md:grid-cols-2">
              <label className="block text-xs font-semibold text-[#806D63]">
                EasyPaisa account / mobile number
                <input
                  value={form.easypaisa_account_number}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      easypaisa_account_number: e.target.value,
                    }))
                  }
                  className={inputClass}
                  placeholder="03XXXXXXXXX"
                  autoComplete="off"
                />
              </label>
              <label className="block text-xs font-semibold text-[#806D63]">
                Account title
                <input
                  value={form.easypaisa_account_title}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      easypaisa_account_title: e.target.value,
                    }))
                  }
                  className={inputClass}
                  placeholder="Restaurant name on EasyPaisa"
                  autoComplete="off"
                />
              </label>
            </div>
          </div>
        </>
      )}

      {error ? (
        <p className="rounded-xl border border-[#D9362B]/25 bg-[#D9362B]/10 px-3 py-2 text-sm text-[#D9362B]">
          {error}
        </p>
      ) : null}

      <button
        type="submit"
        disabled={saving || initialLoading}
        className="dashboard-btn inline-flex items-center gap-2 rounded-xl bg-[#3A2018] px-4 py-2.5 text-sm font-bold text-white disabled:opacity-60"
      >
        <Save className="h-4 w-4" />
        {saving ? "Saving…" : "Save payment settings"}
      </button>
    </form>
  );
}
