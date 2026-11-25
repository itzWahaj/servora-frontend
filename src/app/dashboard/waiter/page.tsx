"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  Banknote,
  Check,
  Clock,
  CreditCard,
  Minus,
  Plus,
  Printer,
  Search,
  ShoppingBag,
  SkipForward,
  Smartphone,
  Sparkles,
} from "lucide-react";
import { createPortal } from "react-dom";
import { api } from "@/lib/api";
import { mapOrderFromApi, useRestaurant } from "@/lib/store";
import type { MenuItem, Order, PaymentMethod, RestaurantTable } from "@/types";
import { cn, formatCurrency } from "@/lib/utils";
import { mediaUrl } from "@/lib/mediaUrl";
import { CategoryRail } from "@/components/menu/CategoryRail";
import {
  paymentMethodLabel,
  tillEligibleMethods,
  type RestaurantPaymentSettings,
} from "@/lib/payment-types";
import {
  OrderPrintSlip,
  printOrderSlip,
} from "@/components/orders/OrderPrintSlip";

const EASE = [0.22, 1, 0.36, 1] as const;

type CartLine = {
  menu_item_id: number;
  name: string;
  unit_price: number;
  quantity: number;
  image_url?: string;
};

type Step = "table" | "menu" | "done";

type TillMethod = Extract<
  PaymentMethod,
  "cod" | "jazzcash" | "easypaisa" | "jazzcash_transfer" | "easypaisa_transfer"
>;

const TILL_METHODS: Array<{
  id: TillMethod;
  label: string;
  hint: string;
  icon: React.ReactNode;
}> = [
  {
    id: "cod",
    label: "Cash",
    hint: "Standard tax",
    icon: <Banknote className="h-3.5 w-3.5" />,
  },
  {
    id: "jazzcash",
    label: "JazzCash",
    hint: "Digital tax",
    icon: <Smartphone className="h-3.5 w-3.5" />,
  },
  {
    id: "easypaisa",
    label: "EasyPaisa",
    hint: "Digital tax",
    icon: <CreditCard className="h-3.5 w-3.5" />,
  },
  {
    id: "jazzcash_transfer",
    label: "JC Transfer",
    hint: "Digital tax",
    icon: <Smartphone className="h-3.5 w-3.5" />,
  },
  {
    id: "easypaisa_transfer",
    label: "EP Transfer",
    hint: "Digital tax",
    icon: <CreditCard className="h-3.5 w-3.5" />,
  },
];

function itemCategoryId(item: MenuItem): number {
  return Number(
    item.category_id ??
      (item as MenuItem & { category?: number }).category ??
      0
  );
}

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
      whileHover={{ y: -3 }}
      whileTap={{ scale: 0.98 }}
      onClick={onAdd}
      className={cn(
        "group relative flex h-full w-full flex-col overflow-hidden rounded-3xl border bg-white text-left shadow-sm transition-shadow",
        qtyInCart > 0
          ? "border-[#3A2018] ring-2 ring-[#3A2018]/20 shadow-md"
          : "border-[#E9DED5] hover:border-[#D9A51C]/55 hover:shadow-md"
      )}
    >
      <div className="relative aspect-[4/3] w-full shrink-0 overflow-hidden bg-[#F5EDE4]">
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

        <div className="absolute top-2.5 right-2.5 left-2.5 flex items-start justify-between gap-2">
          {categoryName ? (
            <span className="inline-flex max-w-[70%] items-center gap-1 rounded-full border border-white/40 bg-white/95 py-0.5 pr-2 pl-0.5 text-[10px] font-bold text-[#2B1A15] shadow-sm">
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

        <div className="absolute right-2.5 bottom-2.5 left-2.5 flex items-center justify-between">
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

      <div className="flex min-h-[7.5rem] flex-1 flex-col gap-1 p-3.5">
        <h3 className="line-clamp-2 min-h-[2.5rem] text-sm font-bold leading-snug text-[#2B1A15] group-hover:text-[#3A2018]">
          {item.name}
        </h3>
        <p className="line-clamp-2 min-h-[2.25rem] text-[11px] leading-relaxed text-[#806D63]">
          {item.description || " "}
        </p>
        <div className="mt-auto flex items-center justify-between gap-2 pt-2">
          <span className="text-sm font-black text-[#3A2018]">
            {formatCurrency(Number(item.price))}
          </span>
          <span className="rounded-lg bg-[#F5EDE4] px-2 py-1 text-[10px] font-bold whitespace-nowrap text-[#806D63] transition group-hover:bg-[#3A2018] group-hover:text-white">
            Tap to add
          </span>
        </div>
      </div>
    </motion.button>
  );
}

export default function WaiterPosPage() {
  const { menuItems, categories, refreshOrders, user, restaurant } =
    useRestaurant();
  const [tables, setTables] = useState<RestaurantTable[]>([]);
  const [tablesReady, setTablesReady] = useState(false);
  const [step, setStep] = useState<Step>("table");
  const [tableId, setTableId] = useState<number | null>(null);
  const [tableSkipped, setTableSkipped] = useState(false);
  const [guestName, setGuestName] = useState("");
  const [notes, setNotes] = useState("");
  const [cart, setCart] = useState<CartLine[]>([]);
  const [categoryId, setCategoryId] = useState<number | "all">("all");
  const [search, setSearch] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<TillMethod>("cod");
  /** Pay at counter now (KFC-style) or settle after they eat. */
  const [payWhen, setPayWhen] = useState<"now" | "later">("later");
  const [placing, setPlacing] = useState(false);
  const [updatingPay, setUpdatingPay] = useState(false);
  const [error, setError] = useState("");
  const [lastOrderNumber, setLastOrderNumber] = useState("");
  const [placedOrder, setPlacedOrder] = useState<Order | null>(null);
  const [slipReady, setSlipReady] = useState(false);
  const [paidUpfront, setPaidUpfront] = useState(false);
  const [myOrders, setMyOrders] = useState<Order[]>([]);
  const [myOrdersLoading, setMyOrdersLoading] = useState(false);
  const [posTab, setPosTab] = useState<"new" | "mine">("new");
  const [paySettings, setPaySettings] =
    useState<RestaurantPaymentSettings | null>(null);

  const eligibleMethods = useMemo(
    () => tillEligibleMethods(paySettings),
    [paySettings]
  );
  const tillMethods = useMemo(
    () => TILL_METHODS.filter((m) => eligibleMethods.includes(m.id)),
    [eligibleMethods]
  );

  const allowed =
    user?.role === "waiter" ||
    user?.role === "owner" ||
    user?.role === "admin" ||
    user?.isPlatformAdmin;

  const loadMyOrders = useCallback(async () => {
    if (!allowed) return;
    setMyOrdersLoading(true);
    try {
      const data = await api.listMyWaiterOrders();
      const rows = (Array.isArray(data) ? data : []) as Record<string, unknown>[];
      setMyOrders(rows.map((r) => mapOrderFromApi(r)));
    } catch {
      setMyOrders([]);
    } finally {
      setMyOrdersLoading(false);
    }
  }, [allowed]);

  useEffect(() => {
    if (!allowed) return;
    void api
      .listTables()
      .then((data) => {
        const list = (Array.isArray(data) ? data : []) as RestaurantTable[];
        setTables(list.filter((t) => t.is_active));
      })
      .catch(() => setTables([]))
      .finally(() => setTablesReady(true));
    queueMicrotask(() => {
      void loadMyOrders();
    });
  }, [allowed, loadMyOrders]);

  const hasTables = tables.length > 0;

  if (tablesReady && !hasTables) {
    if (tableId !== null) setTableId(null);
    if (!tableSkipped) setTableSkipped(true);
    if (step === "table") setStep("menu");
  }

  useEffect(() => {
    if (!allowed || !restaurant.id) return;
    void api
      .getRestaurantPaymentSettings(restaurant.slug || restaurant.id)
      .then((data) =>
        setPaySettings(data as RestaurantPaymentSettings)
      )
      .catch(() => setPaySettings(null));
  }, [allowed, restaurant.id, restaurant.slug]);

  const activePaymentMethod: TillMethod = eligibleMethods.includes(
    paymentMethod
  )
    ? paymentMethod
    : ((eligibleMethods[0] as TillMethod) || "cod");

  const categoryById = useMemo(() => {
    const map = new Map<number, (typeof categories)[number]>();
    for (const c of categories) map.set(Number(c.id), c);
    return map;
  }, [categories]);

  const availableItems = useMemo(
    () => menuItems.filter((m) => m.is_available),
    [menuItems]
  );

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return availableItems.filter((m) => {
      if (
        categoryId !== "all" &&
        itemCategoryId(m) !== Number(categoryId)
      ) {
        return false;
      }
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

  const cashTaxPct = Number(restaurant.tax_rate || 16);
  const digitalTaxPct = Number(restaurant.digital_tax_rate || 8);
  const subtotal = cart.reduce((s, l) => s + l.unit_price * l.quantity, 0);
  const cartTaxPct =
    activePaymentMethod === "cod" ? cashTaxPct : digitalTaxPct;
  const cartTaxAmount =
    payWhen === "now" ? (subtotal * cartTaxPct) / 100 : 0;
  const cartGrandTotal = subtotal + cartTaxAmount;
  const cartCount = cart.reduce((s, l) => s + l.quantity, 0);
  const selectedTableLabel = tables.find((t) => t.id === tableId)?.label;
  const settledTaxPct =
    (placedOrder?.payment_method || activePaymentMethod) === "cod"
      ? cashTaxPct
      : digitalTaxPct;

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
      const method = payWhen === "now" ? activePaymentMethod : "cod";
      const raw = (await api.placeWaiterOrder({
        table_id: tableId,
        guest_name: guestName.trim() || undefined,
        special_instructions: notes.trim() || undefined,
        payment_method: method,
        settle_now: payWhen === "now",
        items: cart.map((l) => ({
          menu_item_id: l.menu_item_id,
          quantity: l.quantity,
        })),
      })) as Record<string, unknown>;
      const mapped = mapOrderFromApi(raw);
      setPlacedOrder(mapped);
      setLastOrderNumber(mapped.order_number);
      setPaymentMethod((mapped.payment_method as TillMethod) || method);
      setPaidUpfront(payWhen === "now");
      setCart([]);
      setGuestName("");
      setNotes("");
      setStep("done");
      setSlipReady(true);
      void refreshOrders();
      void loadMyOrders();
      if (payWhen === "now") {
        window.setTimeout(() => printOrderSlip(), 350);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not place order");
    } finally {
      setPlacing(false);
    }
  };

  const changePlacedPayment = async (
    method: TillMethod,
    { reprint = true }: { reprint?: boolean } = {}
  ) => {
    if (!placedOrder || updatingPay) return;
    const alreadySettled =
      placedOrder.payment_status === "completed" &&
      method === placedOrder.payment_method;
    if (alreadySettled) {
      setPaymentMethod(method);
      if (reprint) window.setTimeout(() => printOrderSlip(), 200);
      return;
    }
    setUpdatingPay(true);
    setError("");
    try {
      const raw = (await api.updateWaiterPayment(
        placedOrder.id,
        method
      )) as Record<string, unknown>;
      const mapped = mapOrderFromApi(raw);
      setPlacedOrder(mapped);
      setPaymentMethod(method);
      setPaidUpfront(true);
      void refreshOrders();
      void loadMyOrders();
      if (reprint) window.setTimeout(() => printOrderSlip(), 350);
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "Could not update payment method"
      );
    } finally {
      setUpdatingPay(false);
    }
  };

  const openMyOrder = (order: Order) => {
    setPlacedOrder(order);
    setLastOrderNumber(order.order_number);
    setPaymentMethod((order.payment_method as TillMethod) || "cod");
    setPaidUpfront(order.payment_status === "completed");
    setSlipReady(true);
    setStep("done");
    setPosTab("new");
  };

  const reset = () => {
    setTableId(null);
    if (hasTables) {
      setTableSkipped(false);
      setStep("table");
    } else {
      setTableSkipped(true);
      setStep("menu");
    }
    setLastOrderNumber("");
    setPlacedOrder(null);
    setSlipReady(false);
    setPaidUpfront(false);
    setError("");
    setSearch("");
    setCategoryId("all");
    setPaymentMethod("cod");
    setPayWhen("later");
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
            Pay now or after eating. Your tables stay here until the bill is
            settled.
          </p>
        </div>
        <div className="flex rounded-2xl border border-[#E9DED5] bg-white p-1 shadow-sm">
          <button
            type="button"
            onClick={() => setPosTab("new")}
            className={cn(
              "rounded-xl px-3.5 py-2 text-xs font-bold transition",
              posTab === "new"
                ? "bg-[#3A2018] text-white"
                : "text-[#806D63] hover:text-[#3A2018]"
            )}
          >
            New order
          </button>
          <button
            type="button"
            onClick={() => {
              setPosTab("mine");
              void loadMyOrders();
            }}
            className={cn(
              "rounded-xl px-3.5 py-2 text-xs font-bold transition",
              posTab === "mine"
                ? "bg-[#3A2018] text-white"
                : "text-[#806D63] hover:text-[#3A2018]"
            )}
          >
            My orders
            {myOrders.filter((o) => o.payment_status !== "completed").length >
            0 ? (
              <span className="ml-1.5 rounded-full bg-[#D9A51C] px-1.5 py-0.5 text-[9px] text-[#1A100C]">
                {
                  myOrders.filter((o) => o.payment_status !== "completed")
                    .length
                }{" "}
                open
              </span>
            ) : null}
          </button>
        </div>
      </motion.div>

      {posTab === "mine" ? (
        <div className="relative space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-bold text-[#2B1A15]">
              Orders you placed
            </h2>
            <button
              type="button"
              onClick={() => void loadMyOrders()}
              className="text-xs font-semibold text-[#806D63] hover:text-[#3A2018]"
            >
              Refresh
            </button>
          </div>
          {myOrdersLoading ? (
            <p className="text-sm text-[#806D63]">Loading…</p>
          ) : myOrders.length === 0 ? (
            <p className="rounded-3xl border border-dashed border-[#E9DED5] bg-white p-8 text-sm text-[#806D63]">
              No dine-in orders under your name yet.
            </p>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {myOrders.map((o) => {
                const unpaid = o.payment_status !== "completed";
                return (
                  <button
                    key={o.id}
                    type="button"
                    onClick={() => openMyOrder(o)}
                    className="rounded-3xl border border-[#E9DED5] bg-white p-4 text-left shadow-sm transition hover:border-[#3A2018]/40 hover:shadow-md"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-black text-[#2B1A15]">
                          {o.order_number}
                        </p>
                        <p className="mt-0.5 text-xs text-[#806D63]">
                          {o.table_label
                            ? `Table ${o.table_label}`
                            : "No table"}{" "}
                          · {o.status.replace(/_/g, " ")}
                        </p>
                      </div>
                      <span
                        className={cn(
                          "rounded-full px-2 py-0.5 text-[10px] font-bold uppercase",
                          unpaid
                            ? "bg-[#D9362B]/12 text-[#D9362B]"
                            : "bg-[#4D8A35]/15 text-[#4D8A35]"
                        )}
                      >
                        {unpaid ? "Unpaid" : "Paid"}
                      </span>
                    </div>
                    <p className="mt-3 line-clamp-2 text-xs text-[#5C463C]">
                      {(o.items || [])
                        .map((i) => `${i.quantity}× ${i.item_name}`)
                        .join(", ") || "—"}
                    </p>
                    <div className="mt-3 flex items-end justify-between">
                      <span className="text-sm font-black text-[#3A2018]">
                        {formatCurrency(o.total)}
                      </span>
                      <span className="text-[10px] font-semibold text-[#806D63]">
                        {paymentMethodLabel(o.payment_method)}
                        {unpaid ? " · settle / print" : " · reprint"}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      ) : null}

      <AnimatePresence mode="wait">
        {posTab === "mine" ? null : step === "table" && hasTables ? (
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
          </motion.div>
        ) : null}

        {posTab === "mine" ? null : step === "menu" ? (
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
                {hasTables ? (
                  <button
                    type="button"
                    onClick={() => setStep("table")}
                    className="rounded-xl border border-[#E9DED5] bg-white px-3 py-1.5 text-xs font-semibold text-[#806D63] transition hover:border-[#3A2018]/30 hover:text-[#3A2018]"
                  >
                    ← Table
                  </button>
                ) : null}
                {hasTables ? (
                  <span className="rounded-xl bg-[#3A2018] px-3 py-1.5 text-xs font-bold text-[#D9A51C]">
                    {tableSkipped
                      ? "No table"
                      : selectedTableLabel
                        ? `Table ${selectedTableLabel}`
                        : "Table"}
                  </span>
                ) : null}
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
                categories={categories.filter((c) => c.is_active !== false)}
                menuItems={availableItems}
                activeCategoryId={categoryId}
                onSelect={setCategoryId}
              />

              {filtered.length === 0 ? (
                <div className="rounded-3xl border border-dashed border-[#E9DED5] bg-white px-6 py-16 text-center text-sm text-[#806D63]">
                  No items match this filter.
                </div>
              ) : (
                <div className="grid grid-cols-2 items-stretch gap-3 md:grid-cols-3">
                  <AnimatePresence mode="popLayout">
                    {filtered.map((item, index) => {
                      const cat = categoryById.get(itemCategoryId(item));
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
                          className="h-full"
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
                <ul className="max-h-52 space-y-2 overflow-y-auto pr-0.5">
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

              <div className="space-y-2 border-t border-[#E9DED5] pt-3">
                <p className="text-[10px] font-bold tracking-wider text-[#806D63] uppercase">
                  When do they pay?
                </p>
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => setPayWhen("now")}
                    className={cn(
                      "rounded-xl border px-2.5 py-2 text-left transition",
                      payWhen === "now"
                        ? "border-[#3A2018] bg-[#3A2018] text-white"
                        : "border-[#E9DED5] bg-[#FFFCF7] text-[#3A2018]"
                    )}
                  >
                    <span className="block text-[11px] font-bold">Pay now</span>
                    <span
                      className={cn(
                        "text-[9px]",
                        payWhen === "now" ? "text-[#D9A51C]" : "text-[#806D63]"
                      )}
                    >
                      Like KFC — bill & slip now
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setPayWhen("later")}
                    className={cn(
                      "rounded-xl border px-2.5 py-2 text-left transition",
                      payWhen === "later"
                        ? "border-[#3A2018] bg-[#3A2018] text-white"
                        : "border-[#E9DED5] bg-[#FFFCF7] text-[#3A2018]"
                    )}
                  >
                    <span className="block text-[11px] font-bold">
                      After eating
                    </span>
                    <span
                      className={cn(
                        "text-[9px]",
                        payWhen === "later"
                          ? "text-[#D9A51C]"
                          : "text-[#806D63]"
                      )}
                    >
                      Bill when they ask
                    </span>
                  </button>
                </div>
              </div>

              {payWhen === "now" ? (
                <div className="space-y-2">
                  <p className="text-[10px] font-bold tracking-wider text-[#806D63] uppercase">
                    Payment method
                  </p>
                  <div className="grid grid-cols-2 gap-1.5">
                    {tillMethods.map((m) => {
                      const active = activePaymentMethod === m.id;
                      const rate =
                        m.id === "cod"
                          ? `${cashTaxPct}%`
                          : `${digitalTaxPct}%`;
                      return (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => setPaymentMethod(m.id)}
                          className={cn(
                            "flex flex-col items-start gap-0.5 rounded-xl border px-2.5 py-2 text-left transition",
                            active
                              ? "border-[#3A2018] bg-[#3A2018] text-white"
                              : "border-[#E9DED5] bg-[#FFFCF7] text-[#3A2018]"
                          )}
                        >
                          <span className="inline-flex items-center gap-1 text-[11px] font-bold">
                            {m.icon}
                            {m.label}
                          </span>
                          <span
                            className={cn(
                              "text-[9px]",
                              active ? "text-[#D9A51C]" : "text-[#806D63]"
                            )}
                          >
                            {rate} tax
                          </span>
                        </button>
                      );
                    })}
                  </div>
                  {tillMethods.length <= 1 ? (
                    <p className="text-[10px] text-[#806D63]">
                      Only Cash is on. Enable JazzCash / EasyPaisa in Settings
                      to offer them at the till.
                    </p>
                  ) : null}
                </div>
              ) : null}

              <div className="space-y-1 rounded-2xl bg-[#FFFCF7] px-3 py-2.5 text-xs">
                <div className="flex justify-between text-[#806D63]">
                  <span>Food</span>
                  <span className="font-semibold tabular-nums text-[#2B1A15]">
                    {formatCurrency(subtotal)}
                  </span>
                </div>
                {payWhen === "now" ? (
                  <>
                    <div className="flex justify-between text-[#806D63]">
                      <span>Tax ({cartTaxPct}%)</span>
                      <span className="font-semibold tabular-nums text-[#2B1A15]">
                        {formatCurrency(cartTaxAmount)}
                      </span>
                    </div>
                    <div className="flex justify-between border-t border-[#E9DED5] pt-1.5 text-sm font-black text-[#2B1A15]">
                      <span>Total</span>
                      <span className="tabular-nums">
                        {formatCurrency(cartGrandTotal)}
                      </span>
                    </div>
                  </>
                ) : (
                  <p className="pt-1 text-[10px] leading-relaxed text-[#806D63]">
                    Tax later when they pay (cash {cashTaxPct}% · digital{" "}
                    {digitalTaxPct}%). You can still change method and reprint.
                  </p>
                )}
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
                {placing
                  ? payWhen === "now"
                    ? "Paying…"
                    : "Sending…"
                  : payWhen === "now"
                    ? "Pay & send to kitchen"
                    : "Send to kitchen"}
              </motion.button>
            </aside>
          </motion.div>
        ) : null}

        {posTab === "mine" ? null : step === "done" ? (
          <motion.div
            key="done"
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            className="relative mx-auto flex w-full max-w-lg flex-col gap-4 rounded-3xl border border-[#E9DED5] bg-white p-6 shadow-sm sm:p-8"
          >
            <div className="flex flex-col items-center text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[#4D8A35]/15 text-[#4D8A35]">
                <Check className="h-7 w-7" />
              </div>
              <h2 className="mt-3 text-xl font-black text-[#2B1A15]">
                {paidUpfront ? "Paid & sent to kitchen" : "Food is with kitchen"}
              </h2>
              <p className="mt-1 text-sm text-[#806D63]">
                {lastOrderNumber ? `${lastOrderNumber} · ` : ""}
                {paidUpfront
                  ? "Slip printed. If they change how they pay, pick a new method for a new slip."
                  : "When they ask for the bill, pick how they pay and print."}
              </p>
            </div>

            <div className="rounded-2xl border border-[#E9DED5] bg-[#FFFCF7] px-4 py-3 text-xs leading-relaxed text-[#5C463C]">
              {paidUpfront ? (
                <>
                  Already paid at the counter. Guest can still change mind —
                  switch Cash ({cashTaxPct}%) ↔ digital ({digitalTaxPct}%) and a{" "}
                  <strong>new slip</strong> prints with the new tax.
                </>
              ) : (
                <>
                  Pay later: print a <strong>cash</strong> bill first (
                  {cashTaxPct}% tax). If they want JazzCash / EasyPaisa instead,
                  change the method — tax becomes {digitalTaxPct}% and a{" "}
                  <strong>new slip</strong> prints.
                </>
              )}
            </div>

            {placedOrder ? (
              <div className="rounded-2xl bg-[#FFFCF7] px-4 py-3 text-sm">
                <div className="flex justify-between text-[#806D63]">
                  <span>Food</span>
                  <span className="font-semibold text-[#2B1A15]">
                    {formatCurrency(placedOrder.subtotal)}
                  </span>
                </div>
                <div className="mt-1 flex justify-between text-[#806D63]">
                  <span>Tax ({settledTaxPct}%)</span>
                  <span className="font-semibold text-[#2B1A15]">
                    {formatCurrency(placedOrder.tax_amount)}
                  </span>
                </div>
                <div className="mt-2 flex justify-between border-t border-[#E9DED5] pt-2 text-base font-black text-[#2B1A15]">
                  <span>Bill total</span>
                  <span>{formatCurrency(placedOrder.total)}</span>
                </div>
                <p className="mt-1 flex flex-wrap items-center gap-2 text-[11px] text-[#806D63]">
                  <span>
                    {paymentMethodLabel(placedOrder.payment_method)}
                  </span>
                  <span
                    className={cn(
                      "rounded-full px-2 py-0.5 text-[9px] font-bold uppercase",
                      placedOrder.payment_status === "completed"
                        ? "bg-[#4D8A35]/15 text-[#4D8A35]"
                        : "bg-[#D9362B]/12 text-[#D9362B]"
                    )}
                  >
                    {placedOrder.payment_status === "completed"
                      ? "Paid"
                      : "Unpaid — settle bill"}
                  </span>
                </p>
              </div>
            ) : null}

            <div className="space-y-2">
              <p className="text-[10px] font-bold tracking-wider text-[#806D63] uppercase">
                How are they paying?
              </p>
              <div className="grid grid-cols-2 gap-1.5">
                {tillMethods.map((m) => {
                  const active =
                    (placedOrder?.payment_method || activePaymentMethod) ===
                    m.id;
                  const rateHint =
                    m.id === "cod"
                      ? `${cashTaxPct}% tax`
                      : `${digitalTaxPct}% tax`;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      disabled={updatingPay}
                      onClick={() => void changePlacedPayment(m.id)}
                      className={cn(
                        "flex flex-col items-start gap-0.5 rounded-xl border px-2.5 py-2 text-left transition disabled:opacity-60",
                        active
                          ? "border-[#3A2018] bg-[#3A2018] text-white"
                          : "border-[#E9DED5] bg-[#FFFCF7] text-[#3A2018] hover:border-[#D9A51C]/60"
                      )}
                    >
                      <span className="inline-flex items-center gap-1 text-[11px] font-bold">
                        {m.icon}
                        {m.label}
                      </span>
                      <span
                        className={cn(
                          "text-[9px]",
                          active ? "text-[#D9A51C]" : "text-[#806D63]"
                        )}
                      >
                        {rateHint} · reprints
                      </span>
                    </button>
                  );
                })}
              </div>
              {tillMethods.length <= 1 ? (
                <p className="text-center text-[10px] text-[#806D63]">
                  Enable more methods in Settings to settle with digital pay.
                </p>
              ) : null}
              {updatingPay ? (
                <p className="text-center text-xs text-[#806D63]">
                  Updating tax & printing new slip…
                </p>
              ) : null}
            </div>

            {error ? (
              <p className="text-center text-xs font-medium text-[#D9362B]">
                {error}
              </p>
            ) : null}

            <div className="flex flex-col gap-2 sm:flex-row">
              <motion.button
                type="button"
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => printOrderSlip()}
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-2xl bg-[#D9A51C] px-4 py-3 text-sm font-bold text-[#1A100C]"
              >
                <Printer className="h-4 w-4" />
                Print bill
              </motion.button>
              <motion.button
                type="button"
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={reset}
                className="flex-1 rounded-2xl border border-[#E9DED5] bg-white px-4 py-3 text-sm font-bold text-[#3A2018]"
              >
                Next table
              </motion.button>
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>

      {slipReady && placedOrder && typeof document !== "undefined"
        ? createPortal(
            <OrderPrintSlip order={placedOrder} restaurant={restaurant} />,
            document.body
          )
        : null}
    </div>
  );
}
