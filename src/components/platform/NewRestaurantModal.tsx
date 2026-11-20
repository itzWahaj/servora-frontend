"use client";

import React, { useEffect } from "react";
import { X } from "lucide-react";
import { PasswordInput } from "@/components/ui/password-input";

export type NewRestaurantForm = {
  name: string;
  slug: string;
  address: string;
  phone: string;
  owner_email: string;
  owner_password: string;
  owner_full_name: string;
};

type Props = {
  open: boolean;
  form: NewRestaurantForm;
  formError: string | null;
  creating: boolean;
  onClose: () => void;
  onChange: (next: NewRestaurantForm) => void;
  onSubmit: (e: React.FormEvent) => void;
};

export function NewRestaurantModal({
  open,
  form,
  formError,
  creating,
  onClose,
  onChange,
  onSubmit,
}: Props) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !creating) onClose();
    };
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [open, creating, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[120] flex items-end justify-center p-4 sm:items-center">
      <button
        type="button"
        aria-label="Close modal backdrop"
        className="absolute inset-0 bg-[#1A100C]/55 backdrop-blur-[2px]"
        onClick={() => {
          if (!creating) onClose();
        }}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="new-restaurant-title"
        className="relative z-10 max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-[1.5rem] border border-[#E9DED5] bg-white shadow-[0_28px_80px_rgba(26,16,12,0.35)]"
      >
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-[#E9DED5] bg-white/95 px-5 py-4 backdrop-blur">
          <div>
            <h3
              id="new-restaurant-title"
              className="text-base font-black tracking-tight text-[#3A2018]"
            >
              New restaurant
            </h3>
            <p className="text-xs text-[#806D63]">
              Provision a tenant and its owner login in one step.
            </p>
          </div>
          <button
            type="button"
            disabled={creating}
            onClick={onClose}
            className="dashboard-btn rounded-xl border border-[#E9DED5] p-2 text-[#806D63] hover:bg-[#F5EDE4] hover:text-[#3A2018] disabled:opacity-50"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={onSubmit} className="space-y-4 px-5 py-5">
          <div className="grid gap-3 sm:grid-cols-2">
            {(
              [
                ["name", "Restaurant name", "Bistro Example", true],
                ["slug", "Slug (optional)", "bistro-example", false],
                ["address", "Address", "City, area", true],
                ["phone", "Phone", "03xxxxxxxxx", true],
                ["owner_full_name", "Owner full name", "Jane Owner", true],
                ["owner_email", "Owner email", "owner@bistro.com", true],
              ] as const
            ).map(([key, label, placeholder, required]) => (
              <label
                key={key}
                className="block text-xs font-semibold text-[#806D63]"
              >
                {label}
                <input
                  required={required}
                  type={key === "owner_email" ? "email" : "text"}
                  value={form[key]}
                  onChange={(e) =>
                    onChange({ ...form, [key]: e.target.value })
                  }
                  placeholder={placeholder}
                  className="mt-1 w-full rounded-xl border border-[#E9DED5] bg-[#FFFCF7] px-3 py-2.5 text-sm font-medium text-[#2B1A15] placeholder:text-[#806D63]/70 focus:border-[#D9A51C] focus:outline-none"
                />
              </label>
            ))}
            <PasswordInput
              required
              minLength={8}
              label="Owner password"
              placeholder="••••••••"
              value={form.owner_password}
              onChange={(e) =>
                onChange({ ...form, owner_password: e.target.value })
              }
              autoComplete="new-password"
            />
          </div>

          {formError ? (
            <p className="rounded-xl border border-[#D9362B]/25 bg-[#D9362B]/10 px-3 py-2 text-xs font-medium text-[#D9362B]">
              {formError}
            </p>
          ) : null}

          <div className="flex flex-col-reverse gap-2 border-t border-[#E9DED5] pt-4 sm:flex-row sm:justify-end">
            <button
              type="button"
              disabled={creating}
              onClick={onClose}
              className="dashboard-btn rounded-xl border border-[#E9DED5] px-4 py-2.5 text-sm font-semibold text-[#3A2018] hover:bg-[#F5EDE4] disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={creating}
              className="dashboard-btn rounded-xl bg-[#3A2018] px-4 py-2.5 text-sm font-bold text-white disabled:opacity-60"
            >
              {creating ? "Creating…" : "Create restaurant"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
