"use client";

import React, { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  Check,
  Clock,
  Minus,
  Plus,
  Search,
  ShoppingBag,
  SkipForward,
  Sparkles,
} from "lucide-react";
import { api } from "@/lib/api";
import { useRestaurant } from "@/lib/store";
import type { MenuItem, RestaurantTable } from "@/types";
import { cn, formatCurrency } from "@/lib/utils";
import { mediaUrl } from "@/lib/mediaUrl";
import { CategoryRail } from "@/components/menu/CategoryRail";

const EASE = [0.22, 1, 0.36, 1] as const;

type CartLine = {
  menu_item_id: number;
  name: string;
  unit_price: number;
  quantity: number;
  image_url?: string;
};

type Step = "table" | "menu" | "done";

function PosItemCard({
  item,
  categoryName,
  categoryImage,
  qtyInCart,
  onAdd,
}: {
  item: MenuItem;
  categoryName?: string;
  categoryImage?: string;
  qtyInCart: number;
  onAdd: () => void;
}) {
  const imageSrc = mediaUrl(item.image_url || categoryImage || "");

  return (
    <motion.button
      type="button"
      layout
      whileHover={{ y: -4 }}
      whileTap={{ scale: 0.98 }}
      onClick={onAdd}
      className={cn(
        "group relative flex flex-col overflow-hidden rounded-3xl border bg-white text-left shadow-sm transition-shadow",
        qtyInCart > 0
          ? "border-[#3A2018] ring-2 ring-[#3A2018]/20 shadow-md"
          : "border-[#E9DED5] hover:border-[#D9A51C]/55 hover:shadow-md"
      )}
    >
      <div className="relative h-36 w-full overflow-hidden bg-[#F5EDE4] sm:h-40">
        {imageSrc ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={imageSrc}
            alt=""
            className="absolute inset-0 h-full w-full object-cover object-center transition-transform duration-500 group-hover:scale-110"
          />
        ) : (
          <span className="absolute inset-0 flex items-center justify-center text-xs font-bold text-[#806D63]">
            No image
          </span>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-[#3A2018]/70 via-transparent to-transparent" />

        <div className="absolute top-2.5 left-2.5 right-2.5 flex items-start justify-between gap-2">
          {categoryName ? (
            <span className="inline-flex max-w-[75%] items-center gap-1 rounded-full border border-white/40 bg-white/95 py-0.5 pl-0.5 pr-2 text-[10px] font-bold text-[#2B1A15] shadow-sm">
              {categoryImage ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={mediaUrl(categoryImage)}
                  alt=""
                  className="h-5 w-5 rounded-md object-cover"
                />
              ) : null}
              <span className="truncate">{categoryName}</span>
            </span>
          ) : (
            <span />
          )}
          {item.is_featured ? (
            <span className="inline-flex items-center gap-0.5 rounded-full bg-[#D9A51C] px-1.5 py-0.5 text-[9px] font-black text-[#3A2018]">
              <Sparkles className="h-2.5 w-2.5" />
              Featured
            </span>
          ) : null}
        </div>

        <div className="absolute bottom-2.5 left-2.5 right-2.5 flex items-center justify-between">
          <span className="rounded-full bg-[#4D8A35]/90 px-2 py-0.5 text-[10px] font-bold tracking-wider text-white uppercase backdrop-blur-md">
            Add
          </span>
          {item.prep_time_minutes ? (
            <span className="inline-flex items-center gap-1 rounded-md bg-[#3A2018]/70 px-1.5 py-0.5 font-mono text-[10px] text-white backdrop-blur-md">
              <Clock className="h-2.5 w-2.5 text-[#D9A51C]" />
              {item.prep_time_minutes}m
            </span>
          ) : null}
        </div>

        {qtyInCart > 0 ? (
          <span className="absolute top-2.5 right-2.5 flex h-7 min-w-7 items-center justify-center rounded-full bg-[#3A2018] px-1.5 text-xs font-black text-[#D9A51C] shadow-lg">
            {qtyInCart}
          </span>
        ) : null}
      </div>

      <div className="flex flex-1 flex-col gap-1 p-3.5">
        <h3 className="line-clamp-2 text-sm font-bold leading-snug text-[#2B1A15] group-hover:text-[#3A2018]">
          {item.name}
        </h3>
        {item.description ? (
          <p className="line-clamp-2 text-[11px] leading-relaxed text-[#806D63]">
            {item.description}
          </p>
        ) : null}
        <div className="mt-auto flex items-center justify-between pt-2">
          <span className="text-sm font-black text-[#3A2018]">
            {formatCurrency(Number(item.price))}
          </span>
          <span className="rounded-lg bg-[#F5EDE4] px-2 py-1 text-[10px] font-bold text-[#806D63] transition group-hover:bg-[#3A2018] group-hover:text-white">
            Tap to add
          </span>
        </div>
      </div>
    </motion.button>
  );
}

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
  const [search, setSearch] = useState("");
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

  const categoryById = useMemo(() => {
    const map = new Map<number, (typeof categories)[number]>();
    for (const c of categories) map.set(c.id, c);
    return map;
  }, [categories]);

  const availableItems = useMemo(
    () => menuItems.filter((m) => m.is_available),
    [menuItems]
  );

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return availableItems.filter((m) => {
      if (categoryId !== "all" && m.category_id !== categoryId) return false;
      if (!term) return true;
      return (
        m.name.toLowerCase().includes(term) ||
        (m.description || "").toLowerCase().includes(term) ||
        (m.category_name || "").toLowerCase().includes(term)
      );
    });
  }, [availableItems, categoryId, search]);

  const qtyById = useMemo(() => {
    const map = new Map<number, number>();
    for (const l of cart) map.set(l.menu_item_id, l.quantity);
    return map;
  }, [cart]);

  const total = cart.reduce((s, l) => s + l.unit_price * l.quantity, 0);
  const cartCount = cart.reduce((s, l) => s + l.quantity, 0);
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
          image_url: item.image_url,
        },
      ];
    });
  };

  const bump = (id: number, delta: number) => {
    setCart((prev) =>
      prev
        .map((l) =>
          l.menu_item_id === id ? { ...l, quantity: l.quantity + delta } : l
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
    setSearch("");
    setCategoryId("all");
  };

  if (!allowed) {
    return (
      <div className="p-8 text-sm text-[#806D63]">
        Waiter POS is for waiter, owner, and admin roles.
      </div>
    );
  }

  return (
    <div className="relative mx-auto flex min-h-[calc(100vh-2rem)] max-w-7xl flex-col gap-5 overflow-hidden p-4 md:p-6">
      <div
        aria-hidden
        className="pointer-events-none absolute -top-20 -right-10 h-52 w-52 rounded-full bg-[#D9A51C]/12 blur-3xl"
      />

      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: EASE }}
        className="relative flex flex-wrap items-end justify-between gap-3"
      >
        <div>
          <div className="mb-1 inline-flex items-center gap-2 rounded-full bg-[#F5EDE4] px-2.5 py-1 text-[10px] font-bold tracking-wider text-[#3A2018] uppercase">
            Floor service
            <span className="rounded-full bg-white px-1.5 py-0.5 text-[#806D63]">
              {availableItems.length} items
            </span>
          </div>
          <h1 className="text-2xl font-black tracking-tight text-[#2B1A15]">
            Waiter POS
          </h1>
          <p className="mt-1 text-sm text-[#806D63]">
            Optional table → menu grid → place dine-in. Same catalog as Menu &
            Items.
          </p>
        </div>
      </motion.div>

      <AnimatePresence mode="wait">
        {step === "table" ? (
          <motion.div
            key="table"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.35, ease: EASE }}
            className="relative space-y-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-sm font-bold text-[#2B1A15]">Select table</h2>
              <motion.button
                type="button"
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.97 }}
                onClick={skipTable}
                className="inline-flex items-center gap-2 rounded-xl border border-[#E9DED5] bg-white px-4 py-2.5 text-sm font-bold text-[#3A2018] shadow-sm"
              >
                <SkipForward className="h-4 w-4 text-[#D9A51C]" />
                Skip table
              </motion.button>
            </div>
            {tables.length === 0 ? (
              <p className="rounded-3xl border border-dashed border-[#E9DED5] bg-white p-8 text-sm text-[#806D63]">
                No active tables. Use Skip table, or ask an owner to add tables.
              </p>
            ) : (
              <div className="grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-6">
                {tables.map((t, i) => (
                  <motion.button
                    key={t.id}
                    type="button"
                    initial={{ opacity: 0, scale: 0.94 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: i * 0.03, ease: EASE }}
                    whileHover={{ y: -3, scale: 1.02 }}
                    whileTap={{ scale: 0.97 }}
                    onClick={() => chooseTable(t.id)}
                    className="rounded-3xl border border-[#E9DED5] bg-white px-3 py-6 text-center text-lg font-black text-[#2B1A15] shadow-sm transition hover:border-[#3A2018] hover:shadow-md"
                  >
                    {t.label}
                  </motion.button>
                ))}
              </div>
            )}
          </motion.div>
        ) : null}

        {step === "menu" ? (
          <motion.div
            key="menu"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.35, ease: EASE }}
            className="relative grid flex-1 gap-4 lg:grid-cols-[1fr_340px]"
          >
            <div className="min-w-0 space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setStep("table")}
                  className="rounded-xl border border-[#E9DED5] bg-white px-3 py-1.5 text-xs font-semibold text-[#806D63] transition hover:border-[#3A2018]/30 hover:text-[#3A2018]"
                >
                  ← Table
                </button>
                <span className="rounded-xl bg-[#3A2018] px-3 py-1.5 text-xs font-bold text-[#D9A51C]">
                  {tableSkipped
                    ? "No table"
                    : selectedTableLabel
                      ? `Table ${selectedTableLabel}`
                      : "Table"}
                </span>
                <span className="text-xs text-[#806D63]">
                  Showing {filtered.length} of {availableItems.length}
                </span>
              </div>

              <div className="relative">
                <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#806D63]" />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search menu items…"
                  className="w-full rounded-2xl border border-[#E9DED5] bg-white py-3 pr-3 pl-10 text-sm shadow-sm outline-none transition focus:border-[#D9A51C] focus:ring-2 focus:ring-[#D9A51C]/20"
                />
              </div>

              <CategoryRail
                categories={categories.filter((c) => c.is_active)}
                menuItems={availableItems}
                activeCategoryId={categoryId}
                onSelect={setCategoryId}
              />

              {filtered.length === 0 ? (
                <div className="rounded-3xl border border-dashed border-[#E9DED5] bg-white px-6 py-16 text-center text-sm text-[#806D63]">
                  No items match this filter.
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-3">
                  <AnimatePresence mode="popLayout">
                    {filtered.map((item, index) => {
                      const cat = categoryById.get(item.category_id);
                      return (
                        <motion.div
                          key={item.id}
                          layout
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, scale: 0.96 }}
                          transition={{
                            delay: Math.min(index * 0.02, 0.2),
                            ease: EASE,
                          }}
                        >
                          <PosItemCard
                            item={item}
                            categoryName={item.category_name || cat?.name}
                            categoryImage={cat?.image_url}
                            qtyInCart={qtyById.get(item.id) || 0}
                            onAdd={() => addItem(item)}
                          />
                        </motion.div>
                      );
                    })}
                  </AnimatePresence>
                </div>
              )}
            </div>

            <aside className="flex h-fit flex-col gap-3 rounded-3xl border border-[#E9DED5] bg-white p-4 shadow-[0_12px_40px_rgba(58,32,24,0.06)] lg:sticky lg:top-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-sm font-black text-[#2B1A15]">
                  <ShoppingBag className="h-4 w-4 text-[#D9A51C]" />
                  Cart
                </div>
                {cartCount > 0 ? (
                  <span className="rounded-full bg-[#3A2018] px-2 py-0.5 text-[10px] font-bold text-[#D9A51C]">
                    {cartCount}
                  </span>
                ) : null}
              </div>
              <input
                className="w-full rounded-xl border border-[#E9DED5] bg-[#FFFCF7] px-3 py-2.5 text-sm outline-none focus:border-[#D9A51C]"
                placeholder="Guest name (optional)"
                value={guestName}
                onChange={(e) => setGuestName(e.target.value)}
              />
              <textarea
                className="w-full rounded-xl border border-[#E9DED5] bg-[#FFFCF7] px-3 py-2.5 text-sm outline-none focus:border-[#D9A51C]"
                placeholder="Notes (optional)"
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
              {cart.length === 0 ? (
                <p className="rounded-2xl bg-[#FFFCF7] px-3 py-6 text-center text-xs text-[#806D63]">
                  Tap a dish photo to add it.
                </p>
              ) : (
                <ul className="max-h-72 space-y-2 overflow-y-auto pr-0.5">
                  {cart.map((l) => (
                    <li
                      key={l.menu_item_id}
                      className="flex items-center gap-2.5 rounded-2xl border border-[#E9DED5] bg-[#FFFCF7] p-2"
                    >
                      <div className="h-11 w-11 shrink-0 overflow-hidden rounded-xl bg-[#F5EDE4]">
                        {l.image_url ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={mediaUrl(l.image_url)}
                            alt=""
                            className="h-full w-full object-cover"
                          />
                        ) : null}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-sm font-semibold text-[#2B1A15]">
                          {l.name}
                        </div>
                        <div className="text-[11px] text-[#806D63]">
                          {formatCurrency(l.unit_price)}
                        </div>
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => bump(l.menu_item_id, -1)}
                          className="rounded-lg border border-[#E9DED5] bg-white p-1.5 hover:bg-[#F5EDE4]"
                        >
                          <Minus className="h-3 w-3" />
                        </button>
                        <span className="w-6 text-center text-xs font-black">
                          {l.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => bump(l.menu_item_id, 1)}
                          className="rounded-lg border border-[#E9DED5] bg-white p-1.5 hover:bg-[#F5EDE4]"
                        >
                          <Plus className="h-3 w-3" />
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
              <div className="border-t border-[#E9DED5] pt-3 text-sm font-black text-[#2B1A15]">
                Est. {formatCurrency(total)}
                <span className="ml-1 text-[10px] font-medium text-[#806D63]">
                  + tax at till
                </span>
              </div>
              {error ? (
                <p className="text-xs font-medium text-[#D9362B]">{error}</p>
              ) : null}
              <motion.button
                type="button"
                disabled={placing || cart.length === 0}
                whileHover={{ scale: placing || !cart.length ? 1 : 1.02 }}
                whileTap={{ scale: placing || !cart.length ? 1 : 0.98 }}
                onClick={() => void place()}
                className="rounded-2xl bg-[#3A2018] py-3.5 text-sm font-bold text-white shadow-lg shadow-[#3A2018]/20 disabled:opacity-50"
              >
                {placing ? "Placing…" : "Place dine-in order"}
              </motion.button>
            </aside>
          </motion.div>
        ) : null}

        {step === "done" ? (
          <motion.div
            key="done"
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            className="relative flex flex-1 flex-col items-center justify-center gap-4 rounded-3xl border border-[#E9DED5] bg-white p-10 text-center shadow-sm"
          >
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-[#4D8A35]/15 text-[#4D8A35]">
              <Check className="h-8 w-8" />
            </div>
            <div>
              <h2 className="text-xl font-black text-[#2B1A15]">Order sent</h2>
              <p className="mt-1 text-sm text-[#806D63]">
                {lastOrderNumber
                  ? `${lastOrderNumber} is on Kitchen & Live Orders.`
                  : "Order is on Kitchen & Live Orders."}
              </p>
            </div>
            <motion.button
              type="button"
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.97 }}
              onClick={reset}
              className="rounded-2xl bg-[#3A2018] px-6 py-3 text-sm font-bold text-white"
            >
              New order
            </motion.button>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
