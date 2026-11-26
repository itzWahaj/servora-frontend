"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "motion/react";
import { Gift, LogOut, Mail, Phone, ShoppingBag, Star, User, X } from "lucide-react";
import {
  fetchCustomerLoyalty,
  type CustomerProfile,
  type LoyaltySummary,
} from "@/lib/customer-order-api";
import { formatCurrency } from "@/lib/utils";
import { useTenantPublic } from "@/lib/tenant-public-context";

type Props = {
  open: boolean;
  customer: CustomerProfile | null;
  restaurantName: string;
  onClose: () => void;
  onSignOut: () => void;
  reservedPoints?: number;
};

export function CustomerProfileModal({
  open,
  customer,
  restaurantName,
  onClose,
  onSignOut,
  reservedPoints = 0,
}: Props) {
  const { basePath } = useTenantPublic();
  const [loyalty, setLoyalty] = useState<LoyaltySummary | null>(null);
  const [wasOpen, setWasOpen] = useState(open);

  if (open !== wasOpen) {
    setWasOpen(open);
  }

  useEffect(() => {
    if (!open) return;
    const html = document.documentElement;
    const body = document.body;
    const prevHtmlOverflow = html.style.overflow;
    const prevBodyOverflow = body.style.overflow;
    const prevBodyPaddingRight = body.style.paddingRight;
    const scrollbarGap = window.innerWidth - html.clientWidth;

    html.style.overflow = "hidden";
    body.style.overflow = "hidden";
    if (scrollbarGap > 0) {
      body.style.paddingRight = `${scrollbarGap}px`;
    }

    return () => {
      html.style.overflow = prevHtmlOverflow;
      body.style.overflow = prevBodyOverflow;
      body.style.paddingRight = prevBodyPaddingRight;
    };
  }, [open]);

  useEffect(() => {
    if (!open || !customer) return;
    let cancelled = false;
    void fetchCustomerLoyalty()
      .then((loy) => {
        if (!cancelled) setLoyalty(loy);
      })
      .catch(() => {
        if (!cancelled) setLoyalty(null);
      });
    return () => {
      cancelled = true;
    };
  }, [open, customer]);

  if (!open || !customer) return null;

  const initials = (customer.full_name || customer.email || "?")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");

  const points =
    loyalty?.loyalty_points ?? customer.loyalty_points ?? 0;
  const availablePoints = Math.max(0, points - reservedPoints);
  const tier = loyalty?.loyalty_tier ?? customer.loyalty_tier ?? "Member";

  return (
    <div className="fixed inset-0 z-[90] flex items-end justify-center overflow-hidden overscroll-none sm:items-center sm:p-6">
      <button
        type="button"
        aria-label="Close"
        className="absolute inset-0 bg-[#1A100C]/65 backdrop-blur-sm"
        onClick={onClose}
      />
      <motion.div
        role="dialog"
        aria-modal="true"
        aria-labelledby="customer-profile-title"
        initial={{ opacity: 0, y: 28, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        className="relative z-10 flex max-h-[92vh] w-full max-w-md flex-col overflow-hidden rounded-t-3xl border border-[#E9DED5] bg-[#FFFCF7] shadow-2xl sm:rounded-3xl"
      >
        <header className="flex items-start justify-between gap-3 border-b border-[#E9DED5] px-5 py-4">
          <div>
            <p className="text-[11px] font-semibold tracking-[0.2em] text-[#D9A51C] uppercase">
              {restaurantName}
            </p>
            <h2
              id="customer-profile-title"
              className="mt-1 font-[family-name:var(--font-display)] text-xl font-bold text-[#2B1A15]"
            >
              Your profile
            </h2>
            <p className="mt-1 text-xs text-[#806D63]">
              Account details for faster checkout.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="shrink-0 rounded-full border border-[#E9DED5] bg-white p-2 text-[#2B1A15]"
          >
            <X className="h-4 w-4" />
          </button>
        </header>

        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain px-5 py-5">
          <div className="flex items-center gap-3 rounded-2xl border border-[#E9DED5] bg-white px-4 py-3">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#D9A51C] text-sm font-bold text-[#1A100C]">
              {initials || <User className="h-5 w-5" />}
            </span>
            <div className="min-w-0">
              <p className="truncate text-sm font-bold text-[#2B1A15]">
                {customer.full_name || "Guest"}
              </p>
              <p className="truncate text-xs text-[#806D63]">
                {customer.email || "No email on file"}
              </p>
            </div>
          </div>

          <div className="rounded-2xl bg-[#3A2018] px-4 py-4 text-white">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] font-semibold tracking-[0.16em] text-[#D9A51C] uppercase">
                {tier}
              </span>
              <Star className="h-4 w-4 text-[#D9A51C]" />
            </div>
            <p className="mt-1 text-2xl font-bold">
              {availablePoints}
              <span className="ml-1 text-sm font-semibold text-white/70">
                pts
              </span>
            </p>
            <p className="mt-1 text-xs text-white/70">
              {loyalty?.orders_count ?? customer.orders_count ?? 0} orders ·{" "}
              {formatCurrency(
                loyalty?.lifetime_spend ?? customer.lifetime_spend ?? 0
              )}{" "}
              spent
            </p>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <Link
              href={`${basePath}/rewards`}
              onClick={onClose}
              className="flex items-center justify-center gap-2 rounded-2xl border border-[#E9DED5] bg-white px-3 py-3 text-xs font-semibold text-[#2B1A15] transition hover:border-[#D9A51C]/50"
            >
              <Gift className="h-4 w-4 text-[#D9A51C]" />
              Rewards
            </Link>
            <Link
              href={`${basePath}/orders`}
              onClick={onClose}
              className="flex items-center justify-center gap-2 rounded-2xl border border-[#E9DED5] bg-white px-3 py-3 text-xs font-semibold text-[#2B1A15] transition hover:border-[#D9A51C]/50"
            >
              <ShoppingBag className="h-4 w-4" />
              Orders
            </Link>
          </div>

          <dl className="space-y-2">
            <div className="flex items-start gap-3 rounded-2xl border border-[#E9DED5] bg-white px-4 py-3">
              <User className="mt-0.5 h-4 w-4 shrink-0 text-[#D9A51C]" />
              <div className="min-w-0">
                <dt className="text-[10px] font-semibold tracking-wide text-[#806D63] uppercase">
                  Full name
                </dt>
                <dd className="mt-0.5 truncate text-sm font-semibold text-[#2B1A15]">
                  {customer.full_name || "—"}
                </dd>
              </div>
            </div>
            <div className="flex items-start gap-3 rounded-2xl border border-[#E9DED5] bg-white px-4 py-3">
              <Mail className="mt-0.5 h-4 w-4 shrink-0 text-[#D9A51C]" />
              <div className="min-w-0">
                <dt className="text-[10px] font-semibold tracking-wide text-[#806D63] uppercase">
                  Email
                </dt>
                <dd className="mt-0.5 truncate text-sm font-semibold text-[#2B1A15]">
                  {customer.email || "—"}
                </dd>
              </div>
            </div>
            <div className="flex items-start gap-3 rounded-2xl border border-[#E9DED5] bg-white px-4 py-3">
              <Phone className="mt-0.5 h-4 w-4 shrink-0 text-[#D9A51C]" />
              <div className="min-w-0">
                <dt className="text-[10px] font-semibold tracking-wide text-[#806D63] uppercase">
                  Phone
                </dt>
                <dd className="mt-0.5 truncate text-sm font-semibold text-[#2B1A15]">
                  {customer.phone || "—"}
                </dd>
              </div>
            </div>
          </dl>

          <button
            type="button"
            onClick={() => {
              onSignOut();
              onClose();
            }}
            className="flex w-full items-center justify-center gap-2 rounded-full border border-[#E9DED5] bg-white px-5 py-3 text-sm font-semibold text-[#2B1A15] transition hover:border-[#D9362B]/40 hover:text-[#D9362B]"
          >
            <LogOut className="h-4 w-4" />
            Sign out
          </button>
        </div>
      </motion.div>
    </div>
  );
}
