"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Eye,
  Search,
  Table2,
} from "lucide-react";
import { useRestaurant } from "@/lib/store";
import {
  formatCurrency,
  formatDateTime,
  getStatusColor,
  getStatusLabel,
  cn,
} from "@/lib/utils";
import { paymentMethodLabel } from "@/lib/payment-types";
import { OverflowScroller } from "@/components/ui/overflow-scroller";
import { StyledSelect } from "@/components/ui/styled-select";
import type { Order } from "@/types";

function itemsSummary(order: Order) {
  if (!order.items?.length) return "—";
  return order.items
    .map((i) => `${i.quantity}× ${i.item_name}`)
    .join(", ");
}

export function OrderAuditTable() {
  const { orders, setSelectedOrderId } = useRestaurant();
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("all");

  const rows = useMemo(() => {
    const term = q.trim().toLowerCase();
    return [...orders]
      .filter((o) => (status === "all" ? true : o.status === status))
      .filter((o) => {
        if (!term) return true;
        const hay = [
          o.order_number,
          o.customer?.name,
          o.customer?.phone,
          o.customer?.email,
          o.order_type,
          o.payment_method,
          itemsSummary(o),
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        return hay.includes(term);
      })
      .sort(
        (a, b) => Date.parse(b.placed_at) - Date.parse(a.placed_at)
      );
  }, [orders, q, status]);

  const totals = useMemo(() => {
    return rows.reduce(
      (acc, o) => {
        acc.subtotal += Number(o.subtotal || 0);
        acc.tax += Number(o.tax_amount || 0);
        acc.delivery += Number(o.delivery_fee || 0);
        acc.discount += Number(o.discount_amount || 0);
        acc.tip += Number(o.tip_amount || 0);
        acc.total += Number(o.total || 0);
        return acc;
      },
      { subtotal: 0, tax: 0, delivery: 0, discount: 0, tip: 0, total: 0 }
    );
  }, [rows]);

  const statusOptions = [
    { value: "all", label: "All statuses" },
    { value: "pending", label: "Pending" },
    { value: "confirmed", label: "Confirmed" },
    { value: "preparing", label: "Preparing" },
    { value: "ready", label: "Ready" },
    { value: "out_for_delivery", label: "Out for delivery" },
    { value: "delivered", label: "Delivered" },
    { value: "cancelled", label: "Cancelled" },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-start gap-3">
          <Link
            href="/dashboard/analytics"
            className="mt-0.5 rounded-full border border-[#E9DED5] bg-white p-2 text-[#2B1A15] transition hover:border-[#D9A51C]/50"
            aria-label="Back to analytics"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div>
            <h1 className="flex items-center gap-2 text-xl font-black tracking-tight text-[#3A2018]">
              <Table2 className="h-5 w-5 text-[#D9A51C]" />
              Order audit
            </h1>
            <p className="mt-1 text-xs text-[#806D63]">
              Full bill breakdown for every order — tax, delivery, tips, and
              totals.
            </p>
          </div>
        </div>
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#806D63]" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search order, guest, phone…"
              className="w-full rounded-xl border border-[#E9DED5] bg-white py-2.5 pr-3 pl-9 text-xs text-[#2B1A15] outline-none focus:border-[#D9A51C]"
            />
          </div>
          <StyledSelect
            aria-label="Filter by status"
            value={status}
            onChange={setStatus}
            options={statusOptions}
            className="w-full sm:w-44"
          />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {[
          { label: "Orders", value: String(rows.length) },
          { label: "Subtotal", value: formatCurrency(totals.subtotal) },
          { label: "Tax", value: formatCurrency(totals.tax) },
          { label: "Delivery", value: formatCurrency(totals.delivery) },
          { label: "Tips", value: formatCurrency(totals.tip) },
          { label: "Gross", value: formatCurrency(totals.total) },
        ].map((card) => (
          <div
            key={card.label}
            className="rounded-2xl border border-[#E9DED5] bg-white px-3 py-3 shadow-sm"
          >
            <p className="text-[10px] font-semibold tracking-wide text-[#806D63] uppercase">
              {card.label}
            </p>
            <p className="mt-1 font-mono text-sm font-black text-[#2B1A15]">
              {card.value}
            </p>
          </div>
        ))}
      </div>

      <div className="dashboard-card overflow-hidden">
        <OverflowScroller>
          <table className="w-full min-w-[1100px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-[#E9DED5] bg-[#F5EDE4] text-[10px] font-bold tracking-wider text-[#806D63] uppercase">
                <th className="px-4 py-3">Order</th>
                <th className="px-4 py-3">Placed</th>
                <th className="px-4 py-3">Guest</th>
                <th className="px-4 py-3">Type</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Items</th>
                <th className="px-4 py-3 text-right">Subtotal</th>
                <th className="px-4 py-3 text-right">Tax</th>
                <th className="px-4 py-3 text-right">Delivery</th>
                <th className="px-4 py-3 text-right">Discount</th>
                <th className="px-4 py-3 text-right">Tip</th>
                <th className="px-4 py-3 text-right">Total</th>
                <th className="px-4 py-3">Payment</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E9DED5]">
              {rows.length === 0 ? (
                <tr>
                  <td
                    colSpan={14}
                    className="px-4 py-12 text-center text-xs text-[#806D63]"
                  >
                    No orders match this filter.
                  </td>
                </tr>
              ) : (
                rows.map((order) => (
                  <tr
                    key={order.id}
                    className="align-top transition-colors hover:bg-[#FFFCF7]"
                  >
                    <td className="px-4 py-3">
                      <p className="font-mono text-xs font-black text-[#2B1A15]">
                        {order.order_number}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-xs whitespace-nowrap text-[#806D63]">
                      {formatDateTime(order.placed_at)}
                    </td>
                    <td className="px-4 py-3">
                      <p className="text-xs font-semibold text-[#2B1A15]">
                        {order.customer?.name || "Guest"}
                      </p>
                      <p className="text-[10px] text-[#806D63]">
                        {order.customer?.phone || order.customer?.email || "—"}
                      </p>
                    </td>
                    <td className="px-4 py-3">
                      <span className="rounded-md bg-[#F5EDE4] px-2 py-0.5 text-[10px] font-bold capitalize text-[#3A2018]">
                        {order.order_type.replace(/_/g, " ")}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={cn(
                          "rounded-md px-2 py-0.5 text-[10px] font-bold",
                          getStatusColor(order.status)
                        )}
                      >
                        {getStatusLabel(order.status)}
                      </span>
                    </td>
                    <td className="max-w-[14rem] px-4 py-3 text-[11px] text-[#806D63]">
                      <p className="line-clamp-2">{itemsSummary(order)}</p>
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-xs text-[#2B1A15]">
                      {formatCurrency(order.subtotal || 0)}
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-xs text-[#2B1A15]">
                      {formatCurrency(order.tax_amount || 0)}
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-xs text-[#2B1A15]">
                      {formatCurrency(order.delivery_fee || 0)}
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-xs text-[#2B1A15]">
                      {formatCurrency(order.discount_amount || 0)}
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-xs text-[#D9A51C]">
                      {formatCurrency(order.tip_amount || 0)}
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-xs font-black text-[#2B1A15]">
                      {formatCurrency(order.total || 0)}
                    </td>
                    <td className="px-4 py-3 text-xs text-[#806D63]">
                      <p className="font-semibold text-[#2B1A15]">
                        {paymentMethodLabel(order.payment_method)}
                      </p>
                      <p className="capitalize">{order.payment_status}</p>
                    </td>
                    <td className="px-4 py-3">
                      <button
                        type="button"
                        onClick={() => setSelectedOrderId(order.id)}
                        className="inline-flex items-center gap-1 rounded-lg border border-[#E9DED5] px-2 py-1.5 text-[11px] font-semibold text-[#3A2018] transition hover:border-[#D9A51C]/50"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        View
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </OverflowScroller>
      </div>
    </div>
  );
}
