"use client";

import React, { useMemo, useState, useSyncExternalStore } from "react";
import {
  ChefHat,
  Clock,
  Volume2,
  VolumeX,
  Ban,
  CheckCircle2,
  Flame,
} from "lucide-react";
import { useRestaurant } from "@/lib/store";
import { OrderDetailsModal } from "@/components/orders/OrderDetailsModal";
import type { Order, OrderStatus } from "@/types";
import { cn, formatCurrency } from "@/lib/utils";

const KITCHEN_COLUMNS: {
  key: OrderStatus;
  title: string;
  hint: string;
  accent: string;
}[] = [
  {
    key: "confirmed",
    title: "Queue",
    hint: "Confirmed — start cooking",
    accent: "border-[#D9A51C]",
  },
  {
    key: "preparing",
    title: "Cooking",
    hint: "On the line",
    accent: "border-[#D9362B]",
  },
  {
    key: "ready",
    title: "Ready",
    hint: "Hand off / pickup",
    accent: "border-[#4D8A35]",
  },
];

function nextKitchenStatus(order: Order): OrderStatus | null {
  if (order.status === "pending") return "confirmed";
  if (order.status === "confirmed") return "preparing";
  if (order.status === "preparing") return "ready";
  if (order.status === "ready") {
    // Delivery leaves the kitchen for courier; pickup / dine-in are done.
    return order.order_type === "delivery" ? "out_for_delivery" : "delivered";
  }
  return null;
}

function orderTypeMeta(order: Order): {
  label: string;
  className: string;
  detail?: string;
} {
  if (order.order_type === "dine_in") {
    const table = order.table_label?.trim() || "No table";
    const waiter = order.placed_by_name?.trim();
    return {
      label: "Dine-in",
      className: "bg-[#3A2018] text-white",
      detail: waiter ? `${table} · Staff: ${waiter}` : `${table} · Staff`,
    };
  }
  if (order.order_type === "pickup") {
    return {
      label: "Pickup",
      className: "bg-[#4D8A35] text-white",
      detail: order.customer?.name
        ? `Guest: ${order.customer.name}`
        : "Customer pickup",
    };
  }
  return {
    label: "Delivery",
    className: "bg-[#D9362B] text-white",
    detail: order.customer?.name
      ? `Guest: ${order.customer.name}`
      : "Customer delivery",
  };
}

function elapsed(iso: string, now: number): string {
  const ms = now - Date.parse(iso);
  if (!Number.isFinite(ms) || ms < 0) return "0m";
  const m = Math.floor(ms / 60000);
  if (m < 60) return `${m}m`;
  return `${Math.floor(m / 60)}h ${m % 60}m`;
}

function useNow(intervalMs = 30_000) {
  return useSyncExternalStore(
    (onStoreChange) => {
      const id = setInterval(onStoreChange, intervalMs);
      return () => clearInterval(id);
    },
    () => Math.floor(Date.now() / intervalMs) * intervalMs,
    () => 0
  );
}

function KitchenTicket({
  order,
  now,
  onOpen,
  onAdvance,
}: {
  order: Order;
  now: number;
  onOpen: () => void;
  onAdvance: () => void;
}) {
  const next = nextKitchenStatus(order);
  const typeMeta = orderTypeMeta(order);
  const urgent =
    now - Date.parse(order.placed_at) > 15 * 60 * 1000 &&
    order.status !== "ready";

  return (
    <div
      className={cn(
        "rounded-2xl border bg-white p-4 shadow-sm",
        urgent ? "border-[#D9362B]" : "border-[#E9DED5]"
      )}
    >
      <button type="button" onClick={onOpen} className="w-full text-left">
        <div className="flex items-start justify-between gap-2">
          <span className="font-mono text-lg font-black text-[#2B1A15]">
            {order.order_number}
          </span>
          <span
            className={cn(
              "inline-flex items-center gap-1 text-xs font-bold",
              urgent ? "text-[#D9362B]" : "text-[#806D63]"
            )}
          >
            <Clock className="h-3.5 w-3.5" />
            {elapsed(order.placed_at, now)}
          </span>
        </div>
        <div className="mt-2 flex flex-wrap gap-1.5">
          <span
            className={cn(
              "rounded-md px-2 py-0.5 text-[10px] font-black tracking-wide uppercase",
              typeMeta.className
            )}
          >
            {typeMeta.label}
          </span>
          {order.order_type === "dine_in" && order.table_label?.trim() ? (
            <span className="rounded-md bg-[#F5EDE4] px-2 py-0.5 text-[10px] font-bold text-[#3A2018]">
              Table {order.table_label}
            </span>
          ) : null}
          {order.order_type === "dine_in" ? (
            <span className="rounded-md border border-[#E9DED5] bg-white px-2 py-0.5 text-[10px] font-bold text-[#806D63]">
              By staff
              {order.placed_by_name ? ` · ${order.placed_by_name}` : ""}
            </span>
          ) : null}
        </div>
        {typeMeta.detail ? (
          <p className="mt-1.5 text-[11px] font-semibold text-[#806D63]">
            {typeMeta.detail}
          </p>
        ) : null}
        <ul className="mt-3 space-y-1.5">
          {order.items.map((item) => (
            <li key={item.id} className="text-sm font-semibold text-[#2B1A15]">
              <span className="font-black text-[#D9362B]">{item.quantity}×</span>{" "}
              {item.item_name}
              {item.modifiers?.length ? (
                <span className="block text-[11px] font-medium text-[#806D63]">
                  {item.modifiers.map((m) => m.modifier_name).join(", ")}
                </span>
              ) : null}
              {item.notes ? (
                <span className="block text-[11px] font-bold text-[#D9362B]">
                  Note: {item.notes}
                </span>
              ) : null}
            </li>
          ))}
        </ul>
        {order.special_instructions ? (
          <p className="mt-2 rounded-lg bg-[#D9A51C]/15 px-2 py-1.5 text-xs font-bold text-[#3A2018]">
            {order.special_instructions}
          </p>
        ) : null}
        <div className="mt-3 flex flex-wrap gap-1.5">
          {(order.tax_amount || 0) > 0 ? (
            <span className="rounded-md bg-[#F5EDE4] px-2 py-0.5 text-[10px] font-bold text-[#3A2018]">
              Tax {formatCurrency(order.tax_amount)}
            </span>
          ) : null}
          {(order.delivery_fee || 0) > 0 ? (
            <span className="rounded-md bg-[#D9362B]/10 px-2 py-0.5 text-[10px] font-bold text-[#D9362B]">
              Delivery {formatCurrency(order.delivery_fee)}
            </span>
          ) : null}
          {(order.tip_amount || 0) > 0 ? (
            <span className="rounded-md bg-[#D9A51C]/20 px-2 py-0.5 text-[10px] font-bold text-[#8A6A10]">
              Tip {formatCurrency(order.tip_amount)}
            </span>
          ) : null}
        </div>
      </button>
      {next ? (
        <button
          type="button"
          onClick={onAdvance}
          className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-[#3A2018] py-3 text-sm font-bold text-white"
        >
          {next === "preparing" ? (
            <>
              <Flame className="h-4 w-4" /> Start cooking
            </>
          ) : next === "ready" ? (
            <>
              <CheckCircle2 className="h-4 w-4" /> Mark ready
            </>
          ) : next === "out_for_delivery" ? (
            <>Ready for courier</>
          ) : (
            <>Hand off / done</>
          )}
        </button>
      ) : null}
    </div>
  );
}

export default function KitchenPortalPage() {
  const {
    orders,
    updateOrderStatus,
    setSelectedOrderId,
    menuItems,
    toggleItemAvailability,
    isSoundEnabled,
    toggleSound,
    user,
  } = useRestaurant();

  const [show86, setShow86] = useState(false);
  const [q, setQ] = useState("");
  const now = useNow();

  const pendingToAccept = useMemo(
    () => orders.filter((o) => o.status === "pending"),
    [orders]
  );

  const byColumn = useMemo(() => {
    const map: Record<string, Order[]> = {};
    for (const col of KITCHEN_COLUMNS) {
      map[col.key] = orders
        .filter((o) => o.status === col.key)
        .sort(
          (a, b) => Date.parse(a.placed_at) - Date.parse(b.placed_at)
        );
    }
    return map;
  }, [orders]);

  const filtered86 = useMemo(() => {
    const term = q.trim().toLowerCase();
    return menuItems
      .filter((m) => !term || m.name.toLowerCase().includes(term))
      .sort((a, b) => Number(b.is_available) - Number(a.is_available) || a.name.localeCompare(b.name));
  }, [menuItems, q]);

  const isKitchen =
    user?.role === "kitchen" ||
    user?.role === "staff" ||
    user?.role === "owner" ||
    user?.role === "admin";

  if (!isKitchen) {
    return (
      <div className="p-8 text-sm text-[#806D63]">
        Kitchen portal is for kitchen and ops staff.
      </div>
    );
  }

  return (
    <div className="flex min-h-[calc(100vh-1rem)] flex-col gap-4 p-4 md:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#3A2018] text-[#D9A51C]">
            <ChefHat className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-2xl font-black tracking-tight text-[#2B1A15]">
              Kitchen
            </h1>
            <p className="text-sm text-[#806D63]">
              All orders to prepare — delivery, pickup, and staff dine-in
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={toggleSound}
            className="inline-flex items-center gap-2 rounded-xl border border-[#E9DED5] bg-white px-3 py-2 text-xs font-bold text-[#3A2018]"
          >
            {isSoundEnabled ? (
              <Volume2 className="h-4 w-4" />
            ) : (
              <VolumeX className="h-4 w-4" />
            )}
            {isSoundEnabled ? "Sound on" : "Muted"}
          </button>
          <button
            type="button"
            onClick={() => setShow86((v) => !v)}
            className={cn(
              "inline-flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-bold",
              show86
                ? "bg-[#D9362B] text-white"
                : "border border-[#E9DED5] bg-white text-[#3A2018]"
            )}
          >
            <Ban className="h-4 w-4" />
            86 board
          </button>
        </div>
      </div>

      {pendingToAccept.length > 0 ? (
        <div className="rounded-2xl border border-[#D9A51C]/50 bg-[#D9A51C]/10 p-4">
          <div className="mb-3 text-xs font-bold tracking-wider text-[#3A2018] uppercase">
            New — accept into kitchen ({pendingToAccept.length})
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {pendingToAccept.map((order) => (
              <KitchenTicket
                key={order.id}
                order={order}
                now={now}
                onOpen={() => setSelectedOrderId(order.id)}
                onAdvance={() => updateOrderStatus(order.id, "confirmed")}
              />
            ))}
          </div>
        </div>
      ) : null}

      <div className="grid flex-1 gap-4 lg:grid-cols-3">
        {KITCHEN_COLUMNS.map((col) => (
          <section
            key={col.key}
            className={cn(
              "flex min-h-[320px] flex-col rounded-2xl border-t-4 bg-[#FFFCF7] border border-[#E9DED5]",
              col.accent
            )}
          >
            <header className="border-b border-[#E9DED5] px-4 py-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-black text-[#2B1A15]">{col.title}</h2>
                <span className="rounded-full bg-[#F5EDE4] px-2 py-0.5 text-[11px] font-bold text-[#3A2018]">
                  {byColumn[col.key]?.length || 0}
                </span>
              </div>
              <p className="text-[11px] text-[#806D63]">{col.hint}</p>
            </header>
            <div className="flex-1 space-y-3 overflow-y-auto p-3">
              {(byColumn[col.key] || []).length === 0 ? (
                <p className="px-1 py-6 text-center text-xs text-[#806D63]">
                  Empty
                </p>
              ) : (
                (byColumn[col.key] || []).map((order) => (
                  <KitchenTicket
                    key={order.id}
                    order={order}
                    now={now}
                    onOpen={() => setSelectedOrderId(order.id)}
                    onAdvance={() => {
                      const next = nextKitchenStatus(order);
                      if (next) updateOrderStatus(order.id, next);
                    }}
                  />
                ))
              )}
            </div>
          </section>
        ))}
      </div>

      {show86 ? (
        <div className="rounded-2xl border border-[#E9DED5] bg-white p-4 shadow-sm">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-black text-[#2B1A15]">86 / restock</h2>
              <p className="text-xs text-[#806D63]">
                Tap an item to mark sold out or bring back.
              </p>
            </div>
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search items…"
              className="rounded-xl border border-[#E9DED5] px-3 py-2 text-sm"
            />
          </div>
          <div className="grid max-h-72 gap-2 overflow-y-auto sm:grid-cols-2 lg:grid-cols-3">
            {filtered86.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => toggleItemAvailability(item.id)}
                className={cn(
                  "flex items-center justify-between rounded-xl border px-3 py-2.5 text-left text-sm font-semibold",
                  item.is_available
                    ? "border-[#E9DED5] bg-[#FFFCF7] text-[#2B1A15]"
                    : "border-[#D9362B]/40 bg-[#D9362B]/10 text-[#D9362B]"
                )}
              >
                <span className="truncate pr-2">{item.name}</span>
                <span className="shrink-0 text-[10px] font-bold uppercase">
                  {item.is_available ? "In stock" : "86’d"}
                </span>
              </button>
            ))}
          </div>
        </div>
      ) : null}

      <OrderDetailsModal />
    </div>
  );
}
