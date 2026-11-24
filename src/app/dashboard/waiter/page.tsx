"use client";

import React, { useEffect, useMemo, useState } from "react";
import { Check, Minus, Plus, ShoppingBag, SkipForward } from "lucide-react";
import { api } from "@/lib/api";
import { useRestaurant } from "@/lib/store";
import type { MenuItem, RestaurantTable } from "@/types";
import { cn } from "@/lib/utils";

type CartLine = {
  menu_item_id: number;
  name: string;
  unit_price: number;
  quantity: number;
};

type Step = "table" | "menu" | "done";

export default function WaiterPosPage() {
  const { menuItems, categories, refreshOrders, user } = useRestaurant();
  const [tables, setTables] = useState<RestaurantTable[]>([]);
  const [step, setStep] = useState<Step>("table");
  const [tableId, setTableId] = useState<number | null>(null);
  const [tableSkipped, setTableSkipped] = useState(false);
  const [guestName, setGuestName] = useState("");
  const [notes, setNotes] = useState("");
  const [cart, setCart] = useState<CartLine[]>([]);
  const [categoryId, setCategoryId] = useState<number | "all">("all");
  const [placing, setPlacing] = useState(false);
  const [error, setError] = useState("");
  const [lastOrderNumber, setLastOrderNumber] = useState("");

  const allowed =
    user?.role === "waiter" ||
    user?.role === "owner" ||
    user?.role === "admin" ||
    user?.isPlatformAdmin;

  useEffect(() => {
    if (!allowed) return;
    void api
      .listTables()
      .then((data) => {
        const list = (Array.isArray(data) ? data : []) as RestaurantTable[];
        setTables(list.filter((t) => t.is_active));
      })
      .catch(() => setTables([]));
  }, [allowed]);

  const availableItems = useMemo(
    () => menuItems.filter((m) => m.is_available),
    [menuItems]
  );

  const filtered = useMemo(() => {
    if (categoryId === "all") return availableItems;
    return availableItems.filter((m) => m.category_id === categoryId);
  }, [availableItems, categoryId]);

  const total = cart.reduce((s, l) => s + l.unit_price * l.quantity, 0);

  const selectedTableLabel = tables.find((t) => t.id === tableId)?.label;

  const addItem = (item: MenuItem) => {
    setCart((prev) => {
      const existing = prev.find((l) => l.menu_item_id === item.id);
      if (existing) {
        return prev.map((l) =>
          l.menu_item_id === item.id
            ? { ...l, quantity: l.quantity + 1 }
            : l
        );
      }
      return [
        ...prev,
        {
          menu_item_id: item.id,
          name: item.name,
          unit_price: Number(item.price),
          quantity: 1,
        },
      ];
    });
  };

  const bump = (id: number, delta: number) => {
    setCart((prev) =>
      prev
        .map((l) =>
          l.menu_item_id === id
            ? { ...l, quantity: l.quantity + delta }
            : l
        )
        .filter((l) => l.quantity > 0)
    );
  };

  const chooseTable = (id: number) => {
    setTableId(id);
    setTableSkipped(false);
    setStep("menu");
  };

  const skipTable = () => {
    setTableId(null);
    setTableSkipped(true);
    setStep("menu");
  };

  const place = async () => {
    if (cart.length === 0) return;
    setPlacing(true);
    setError("");
    try {
      const order = (await api.placeWaiterOrder({
        table_id: tableId,
        guest_name: guestName.trim() || undefined,
        special_instructions: notes.trim() || undefined,
        items: cart.map((l) => ({
          menu_item_id: l.menu_item_id,
          quantity: l.quantity,
        })),
      })) as { order_number?: string };
      setLastOrderNumber(String(order.order_number || ""));
      setCart([]);
      setGuestName("");
      setNotes("");
      setStep("done");
      void refreshOrders();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not place order");
    } finally {
      setPlacing(false);
    }
  };

  const reset = () => {
    setStep("table");
    setTableId(null);
    setTableSkipped(false);
    setLastOrderNumber("");
    setError("");
  };

  if (!allowed) {
    return (
      <div className="p-8 text-sm text-[#806D63]">
        Waiter POS is for waiter, owner, and admin roles.
      </div>
    );
  }

  return (
    <div className="mx-auto flex min-h-[calc(100vh-2rem)] max-w-6xl flex-col gap-6 p-4 md:p-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#2B1A15]">
          Waiter POS
        </h1>
        <p className="mt-1 text-sm text-[#806D63]">
          Optional table → menu → place dine-in (cash). Shows on Live Orders.
        </p>
      </div>

      {step === "table" ? (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-sm font-bold text-[#2B1A15]">Select table</h2>
            <button
              type="button"
              onClick={skipTable}
              className="inline-flex items-center gap-2 rounded-xl border border-[#E9DED5] bg-white px-4 py-2.5 text-sm font-bold text-[#3A2018]"
            >
              <SkipForward className="h-4 w-4" />
              Skip table
            </button>
          </div>
          {tables.length === 0 ? (
            <p className="rounded-2xl border border-dashed border-[#E9DED5] bg-white p-6 text-sm text-[#806D63]">
              No active tables. Use Skip table, or ask an owner to add tables.
            </p>
          ) : (
            <div className="grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-6">
              {tables.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => chooseTable(t.id)}
                  className="rounded-2xl border border-[#E9DED5] bg-white px-3 py-5 text-center text-base font-black text-[#2B1A15] shadow-sm transition hover:border-[#3A2018]"
                >
                  {t.label}
                </button>
              ))}
            </div>
          )}
        </div>
      ) : null}

      {step === "menu" ? (
        <div className="grid flex-1 gap-4 lg:grid-cols-[1fr_320px]">
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setStep("table")}
                className="rounded-lg border border-[#E9DED5] px-2.5 py-1.5 text-xs font-semibold text-[#806D63]"
              >
                ← Table
              </button>
              <span className="rounded-lg bg-[#F5EDE4] px-2.5 py-1 text-xs font-bold text-[#3A2018]">
                {tableSkipped
                  ? "No table"
                  : selectedTableLabel
                    ? `Table ${selectedTableLabel}`
                    : "Table"}
              </span>
            </div>

            <div className="flex gap-2 overflow-x-auto pb-1">
              <button
                type="button"
                onClick={() => setCategoryId("all")}
                className={cn(
                  "shrink-0 rounded-full px-3 py-1.5 text-xs font-bold",
                  categoryId === "all"
                    ? "bg-[#3A2018] text-white"
                    : "bg-white text-[#806D63] border border-[#E9DED5]"
                )}
              >
                All
              </button>
              {categories
                .filter((c) => c.is_active)
                .map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setCategoryId(c.id)}
                    className={cn(
                      "shrink-0 rounded-full px-3 py-1.5 text-xs font-bold",
                      categoryId === c.id
                        ? "bg-[#3A2018] text-white"
                        : "bg-white text-[#806D63] border border-[#E9DED5]"
                    )}
                  >
                    {c.name}
                  </button>
                ))}
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {filtered.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => addItem(item)}
                  className="rounded-2xl border border-[#E9DED5] bg-white p-3 text-left shadow-sm transition hover:border-[#3A2018]"
                >
                  <div className="text-sm font-bold text-[#2B1A15] line-clamp-2">
                    {item.name}
                  </div>
                  <div className="mt-2 text-sm font-black text-[#3A2018]">
                    Rs {Number(item.price).toLocaleString()}
                  </div>
                </button>
              ))}
            </div>
          </div>

          <aside className="flex h-fit flex-col gap-3 rounded-2xl border border-[#E9DED5] bg-white p-4 shadow-sm lg:sticky lg:top-4">
            <div className="flex items-center gap-2 text-sm font-bold text-[#2B1A15]">
              <ShoppingBag className="h-4 w-4" />
              Cart
            </div>
            <input
              className="w-full rounded-xl border border-[#E9DED5] px-3 py-2 text-sm"
              placeholder="Guest name (optional)"
              value={guestName}
              onChange={(e) => setGuestName(e.target.value)}
            />
            <textarea
              className="w-full rounded-xl border border-[#E9DED5] px-3 py-2 text-sm"
              placeholder="Notes (optional)"
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
            {cart.length === 0 ? (
              <p className="text-xs text-[#806D63]">Tap items to add.</p>
            ) : (
              <ul className="max-h-64 space-y-2 overflow-y-auto">
                {cart.map((l) => (
                  <li
                    key={l.menu_item_id}
                    className="flex items-center justify-between gap-2 text-sm"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="truncate font-semibold text-[#2B1A15]">
                        {l.name}
                      </div>
                      <div className="text-xs text-[#806D63]">
                        Rs {l.unit_price.toLocaleString()}
                      </div>
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => bump(l.menu_item_id, -1)}
                        className="rounded-md border border-[#E9DED5] p-1"
                      >
                        <Minus className="h-3 w-3" />
                      </button>
                      <span className="w-6 text-center text-xs font-bold">
                        {l.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => bump(l.menu_item_id, 1)}
                        className="rounded-md border border-[#E9DED5] p-1"
                      >
                        <Plus className="h-3 w-3" />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
            <div className="border-t border-[#E9DED5] pt-3 text-sm font-black text-[#2B1A15]">
              Est. Rs {total.toLocaleString()}
              <span className="ml-1 text-[10px] font-medium text-[#806D63]">
                + tax at till
              </span>
            </div>
            {error ? (
              <p className="text-xs font-medium text-[#D9362B]">{error}</p>
            ) : null}
            <button
              type="button"
              disabled={placing || cart.length === 0}
              onClick={() => void place()}
              className="rounded-xl bg-[#3A2018] py-3 text-sm font-bold text-white disabled:opacity-50"
            >
              {placing ? "Placing…" : "Place dine-in order"}
            </button>
          </aside>
        </div>
      ) : null}

      {step === "done" ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-4 rounded-2xl border border-[#E9DED5] bg-white p-10 text-center shadow-sm">
          <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[#4D8A35]/15 text-[#4D8A35]">
            <Check className="h-7 w-7" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-[#2B1A15]">Order sent</h2>
            <p className="mt-1 text-sm text-[#806D63]">
              {lastOrderNumber
                ? `${lastOrderNumber} is on Live Orders.`
                : "Order is on Live Orders."}
            </p>
          </div>
          <button
            type="button"
            onClick={reset}
            className="rounded-xl bg-[#3A2018] px-5 py-2.5 text-sm font-bold text-white"
          >
            New order
          </button>
        </div>
      ) : null}
    </div>
  );
}
