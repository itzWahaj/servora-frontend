"use client";

import React, { useCallback, useEffect, useState } from "react";
import { CreditCard, Save } from "lucide-react";
import { PasswordInput } from "@/components/ui/password-input";
import type { RestaurantPaymentSettings } from "@/lib/payment-types";

type Props = {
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
  available_methods: ["cod"],
};

export function PaymentSettingsCard({
  load,
  save,
  title = "Online payments",
  description = "JazzCash and EasyPaisa credentials for this restaurant only. Leave secret fields blank to keep the current value. COD is always available.",
}: Props) {
  const [row, setRow] = useState<RestaurantPaymentSettings>(empty);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [form, setForm] = useState({
    jazzcash_enabled: false,
    jazzcash_merchant_id: "",
    jazzcash_password: "",
    jazzcash_integrity_salt: "",
    easypaisa_enabled: false,
    easypaisa_store_id: "",
    easypaisa_hash_key: "",
  });

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await load();
      setRow(data);
      setForm({
        jazzcash_enabled: Boolean(data.jazzcash_enabled),
        jazzcash_merchant_id: data.jazzcash_merchant_id || "",
        jazzcash_password: "",
        jazzcash_integrity_salt: "",
        easypaisa_enabled: Boolean(data.easypaisa_enabled),
        easypaisa_store_id: data.easypaisa_store_id || "",
        easypaisa_hash_key: "",
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load payments");
    } finally {
      setLoading(false);
    }
  }, [load]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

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
      setForm((prev) => ({
        ...prev,
        jazzcash_enabled: Boolean(data.jazzcash_enabled),
        jazzcash_merchant_id: data.jazzcash_merchant_id || "",
        jazzcash_password: "",
        jazzcash_integrity_salt: "",
        easypaisa_enabled: Boolean(data.easypaisa_enabled),
        easypaisa_store_id: data.easypaisa_store_id || "",
        easypaisa_hash_key: "",
      }));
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

      {loading ? (
        <p className="text-sm text-[#806D63]">Loading payment settings…</p>
      ) : (
        <>
          <p className="text-[11px] font-semibold text-[#806D63]">
            Available at checkout:{" "}
            {(row.available_methods || ["cod"]).join(", ")}
          </p>

          <div className="space-y-3 rounded-2xl border border-[#E9DED5] bg-[#FFFCF7] p-4">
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
              Enable JazzCash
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
              Enable EasyPaisa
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
        </>
      )}

      {error ? (
        <p className="rounded-xl border border-[#D9362B]/25 bg-[#D9362B]/10 px-3 py-2 text-sm text-[#D9362B]">
          {error}
        </p>
      ) : null}

      <button
        type="submit"
        disabled={saving || loading}
        className="dashboard-btn inline-flex items-center gap-2 rounded-xl bg-[#3A2018] px-4 py-2.5 text-sm font-bold text-white disabled:opacity-60"
      >
        <Save className="h-4 w-4" />
        {saving ? "Saving…" : "Save payment settings"}
      </button>
    </form>
  );
}
