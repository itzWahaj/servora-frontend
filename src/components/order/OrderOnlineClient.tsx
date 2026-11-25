"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import {
  ArrowLeft,
  ChevronDown,
  Minus,
  Plus,
  ShoppingBag,
  Tag,
  Trash2,
  User,
} from "lucide-react";
import { useTenantPublic } from "@/lib/tenant-public-context";
import { useCustomerCart } from "@/lib/customer-cart";
import {
  createCustomerAddress,
  customerLogout,
  fetchCustomerAddresses,
  fetchCustomerMe,
  fetchLiveVouchers,
  fetchPublicPaymentMethods,
  formatVoucherOffer,
  placeCustomerOrder,
  setDefaultCustomerAddress,
  validateVoucher,
  PaymentInitiateError,
  type CustomerProfile,
  type LiveVoucher,
  type PaymentMethodsPayload,
} from "@/lib/customer-order-api";
import { isCustomerSignedIn } from "@/lib/customer-session";
import {
  getFulfillmentPrefs,
  saveFulfillmentPrefs,
  type FulfillmentPrefs,
} from "@/lib/fulfillment-prefs";
import {
  cityFromAddress,
  isPostcode,
  sanitizeCity,
} from "@/lib/reverse-geocode";
import { formatCurrency, cn } from "@/lib/utils";
import { mediaUrl } from "@/lib/mediaUrl";
import { paymentMethodLabel } from "@/lib/payment-types";
import type { MenuItem, OrderAddress, PaymentMethod } from "@/types";
import {
  CustomerAuthGate,
  type AuthIntent,
} from "@/components/order/CustomerAuthGate";
import { CustomerProfileModal } from "@/components/order/CustomerProfileModal";
import { FulfillmentGateModal } from "@/components/order/FulfillmentGateModal";
import { OrderItemSheet } from "@/components/order/OrderItemSheet";

type Step = "menu" | "checkout" | "done";

function asTaxRate(raw: number): number {
  if (!Number.isFinite(raw) || raw <= 0) return 0;
  return raw > 1 ? raw / 100 : raw;
}

function pickDefaultAddress(addrs: OrderAddress[]): number | null {
  const def = addrs.find((a) => a.is_default);
  return (def || addrs[0])?.id ?? null;
}

export function OrderOnlineClient() {
  const { restaurant, links, categories, menuItems, menuLoading, basePath } =
    useTenantPublic();
  const {
    lines,
    itemCount,
    subtotal,
    rewardPointsReserved,
    addItem,
    addRewardItem,
    setQuantity,
    removeLine,
    clearCart,
  } = useCustomerCart();

  const [categoryId, setCategoryId] = useState<number | null>(null);
  const [sheetItem, setSheetItem] = useState<MenuItem | null>(null);
  const [step, setStep] = useState<Step>("menu");
  const [authOpen, setAuthOpen] = useState(false);
  const [authIntent, setAuthIntent] = useState<AuthIntent>("checkout");
  const [profileOpen, setProfileOpen] = useState(false);
  const [fulfillOpen, setFulfillOpen] = useState(false);
  const [fulfillment, setFulfillment] = useState<FulfillmentPrefs | null>(
    null
  );
  const [customer, setCustomer] = useState<CustomerProfile | null>(null);
  const [orderType, setOrderType] = useState<"pickup" | "delivery">("pickup");
  const [addresses, setAddresses] = useState<OrderAddress[]>([]);
  const [addressId, setAddressId] = useState<number | null>(null);
  const [newAddress, setNewAddress] = useState({
    line1: "",
    line2: "",
    city: "Faisalabad",
  });
  const [instructions, setInstructions] = useState("");
  const [tip, setTip] = useState(0);
  const [voucher, setVoucher] = useState("");
  const [voucherDiscount, setVoucherDiscount] = useState(0);
  const [voucherMsg, setVoucherMsg] = useState("");
  const [voucherBusy, setVoucherBusy] = useState(false);
  const [defaultBusy, setDefaultBusy] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("cod");
  const [transferRef, setTransferRef] = useState("");
  const [proofFile, setProofFile] = useState<File | null>(null);
  const [payMethods, setPayMethods] = useState<PaymentMethodsPayload>({
    methods: ["cod"],
    till_methods: ["cod"],
    details: {},
  });
  const [error, setError] = useState("");
  const [placing, setPlacing] = useState(false);
  const [confirmation, setConfirmation] = useState<{
    order_number: string;
    total: number;
    redirectUrl: string | null;
  } | null>(null);
  const [mobileCartOpen, setMobileCartOpen] = useState(false);
  const [liveVouchers, setLiveVouchers] = useState<LiveVoucher[]>([]);

  const activeCategories = useMemo(
    () =>
      categories
        .filter((c) => c.is_active && c.slug !== "extra-toppings")
        .sort((a, b) => a.sort_order - b.sort_order),
    [categories]
  );

  const effectiveCategory =
    categoryId && activeCategories.some((c) => c.id === categoryId)
      ? categoryId
      : activeCategories[0]?.id ?? null;

  const visibleItems = useMemo(
    () =>
      menuItems.filter(
        (m) =>
          m.is_available &&
          (effectiveCategory == null || m.category_id === effectiveCategory)
      ),
    [menuItems, effectiveCategory]
  );

  useEffect(() => {
    void fetchPublicPaymentMethods(restaurant.slug).then((p) => {
      setPayMethods(p);
      if (p.methods[0]) setPaymentMethod(p.methods[0]);
    });
  }, [restaurant.slug]);

  useEffect(() => {
    void fetchLiveVouchers(restaurant.id).then(setLiveVouchers);
  }, [restaurant.id]);

  useEffect(() => {
    queueMicrotask(() => {
      const prefs = getFulfillmentPrefs(restaurant.id);
      if (prefs) {
        const cityFallback =
          cityFromAddress(links.address) || "Faisalabad";
        const cleaned: FulfillmentPrefs = {
          ...prefs,
          city: sanitizeCity(prefs.city || cityFallback, cityFallback),
        };
        if (cleaned.city !== prefs.city) {
          saveFulfillmentPrefs(restaurant.id, cleaned);
        }
        setFulfillment(cleaned);
        setOrderType(cleaned.orderType);
        if (cleaned.orderType === "delivery") {
          setNewAddress({
            line1: cleaned.address_line_1 || "",
            line2: cleaned.address_line_2 || "",
            city: cleaned.city || cityFallback,
          });
        }
        setFulfillOpen(false);
      } else if (restaurant.is_accepting_orders) {
        setFulfillOpen(true);
      }
    });
  }, [restaurant.id, restaurant.is_accepting_orders, links.address]);

  useEffect(() => {
    if (!isCustomerSignedIn()) return;
    void (async () => {
      try {
        const me = await fetchCustomerMe();
        setCustomer(me);
        const addrs = await fetchCustomerAddresses();
        setAddresses(addrs);
        setAddressId(pickDefaultAddress(addrs));
      } catch {
        setCustomer(null);
      }
    })();
  }, []);

  const deliveryFee =
    orderType === "delivery" ? Number(restaurant.delivery_fee || 0) : 0;
  const tipAmount = orderType === "delivery" ? tip : 0;
  const taxRate = asTaxRate(
    paymentMethod === "cod"
      ? restaurant.tax_rate
      : restaurant.digital_tax_rate
  );
  const taxAmount = subtotal * taxRate;
  const estimatedTotal = Math.max(
    0,
    subtotal + deliveryFee + tipAmount + taxAmount - voucherDiscount
  );
  const belowMin =
    restaurant.min_order_amount > 0 &&
    subtotal < restaurant.min_order_amount;
  const selectedAddress = addresses.find((a) => a.id === addressId);
  const restaurantCity = cityFromAddress(links.address) || "Faisalabad";
  const deliveryCity = sanitizeCity(
    fulfillment?.city || newAddress.city || restaurantCity,
    restaurantCity
  );
  const fulfillmentSummary =
    orderType === "delivery"
      ? [
          fulfillment?.address_line_1 || newAddress.line1,
          fulfillment?.address_line_2 || newAddress.line2,
          isPostcode(deliveryCity) ? restaurantCity : deliveryCity,
        ]
          .filter(Boolean)
          .join(", ") || "Set delivery address"
      : links.address || "Pickup at the restaurant";
  const featuredVoucher = liveVouchers[0] ?? null;

  const quickAdd = (item: MenuItem, e: React.MouseEvent) => {
    e.stopPropagation();
    const mods = item.modifiers || [];
    if (mods.length > 0) {
      setSheetItem(item);
      return;
    }
    addItem(item, [], 1);
  };

  const openAuth = (intent: AuthIntent) => {
    setAuthIntent(intent);
    setAuthOpen(true);
  };

  const goCheckout = () => {
    if (!itemCount) return;
    if (!isCustomerSignedIn() || !customer) {
      openAuth("checkout");
      return;
    }
    setStep("checkout");
    setMobileCartOpen(false);
  };

  const afterAuth = async (profile: CustomerProfile) => {
    setCustomer(profile);
    try {
      const addrs = await fetchCustomerAddresses();
      setAddresses(addrs);
      setAddressId(pickDefaultAddress(addrs));
    } catch {
      /* empty */
    }
    if (authIntent === "checkout") {
      setStep("checkout");
      setMobileCartOpen(false);
    }
  };

  const applyVoucher = async () => {
    setVoucherMsg("");
    if (!voucher.trim()) {
      setVoucherDiscount(0);
      setVoucherMsg("Enter a code");
      return;
    }
    if (!isCustomerSignedIn()) {
      openAuth("checkout");
      return;
    }
    setVoucherBusy(true);
    try {
      const res = await validateVoucher({
        code: voucher,
        subtotal,
        restaurant_id: restaurant.id,
      });
      const amount = Number(res.discount_amount || 0);
      setVoucherDiscount(amount > 0 ? amount : 0);
      setVoucherMsg(
        amount > 0
          ? res.message || `Saved ${formatCurrency(amount)}`
          : res.message || "Voucher applied"
      );
    } catch (e) {
      setVoucherDiscount(0);
      setVoucherMsg(e instanceof Error ? e.message : "Invalid voucher");
    } finally {
      setVoucherBusy(false);
    }
  };

  const makeDefaultAddress = async () => {
    if (!addressId) return;
    setDefaultBusy(true);
    setError("");
    try {
      const updated = await setDefaultCustomerAddress(addressId);
      setAddresses((prev) =>
        prev.map((a) => ({
          ...a,
          is_default: a.id === updated.id,
        }))
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not set default");
    } finally {
      setDefaultBusy(false);
    }
  };

  const place = async () => {
    setError("");
    if (!customer) {
      openAuth("checkout");
      return;
    }
    if (belowMin) {
      setError(
        `Minimum order is ${formatCurrency(restaurant.min_order_amount)}`
      );
      return;
    }
    let deliveryAddressId = addressId;
    if (orderType === "delivery") {
      if (!deliveryAddressId) {
        if (!newAddress.line1.trim()) {
          setError("Enter a delivery address");
          return;
        }
        try {
          const created = await createCustomerAddress({
            address_line_1: newAddress.line1,
            address_line_2: newAddress.line2 || undefined,
            city: sanitizeCity(
              newAddress.city || restaurantCity,
              restaurantCity
            ),
            label: "home",
            is_default: true,
            latitude: fulfillment?.latitude ?? null,
            longitude: fulfillment?.longitude ?? null,
          });
          deliveryAddressId = created.id;
          setAddresses((prev) => [...prev, created]);
          setAddressId(created.id);
        } catch (e) {
          setError(e instanceof Error ? e.message : "Could not save address");
          return;
        }
      }
    }

    const isTransfer =
      paymentMethod === "jazzcash_transfer" ||
      paymentMethod === "easypaisa_transfer";
    if (isTransfer && !proofFile && !transferRef.trim()) {
      setError("Add a transfer reference or upload payment proof");
      return;
    }

    setPlacing(true);
    try {
      const result = await placeCustomerOrder({
        restaurant_id: restaurant.id,
        order_type: orderType,
        delivery_address_id:
          orderType === "delivery" ? deliveryAddressId : null,
        special_instructions: instructions,
        tip_amount: tipAmount,
        voucher_code: voucher || undefined,
        items: lines.map((l) => ({
          menu_item_id: l.menu_item.id,
          quantity: l.quantity,
          notes: l.notes || undefined,
          modifiers: l.selected_modifiers.map((m) => ({ modifier_id: m.id })),
          loyalty_reward_id: l.loyalty_reward_id,
        })),
        payment_method: paymentMethod,
        transfer_reference: transferRef || undefined,
        proof_file: proofFile,
      });
      clearCart();
      setConfirmation({
        order_number: result.order.order_number,
        total: result.order.total,
        redirectUrl: result.redirectUrl,
      });
      setStep("done");
      if (result.redirectUrl) {
        window.location.href = result.redirectUrl;
      }
    } catch (e) {
      if (e instanceof PaymentInitiateError) {
        setError(
          `Order #${e.orderId} created but payment failed: ${e.message}`
        );
      } else {
        setError(e instanceof Error ? e.message : "Could not place order");
      }
    } finally {
      setPlacing(false);
    }
  };

  if (!restaurant.is_accepting_orders) {
    return (
      <div className="mx-auto flex min-h-[70vh] max-w-lg flex-col items-center justify-center gap-4 px-6 text-center">
        <h1 className="font-[family-name:var(--font-display)] text-2xl font-bold text-[#2B1A15]">
          Kitchen paused
        </h1>
        <p className="text-sm text-[#806D63]">
          {restaurant.name} is not accepting online orders right now.
        </p>
        <Link
          href={basePath}
          className="rounded-full bg-[#3A2018] px-5 py-2.5 text-sm font-bold text-white"
        >
          Back to site
        </Link>
      </div>
    );
  }

  if (step === "done" && confirmation) {
    return (
      <div className="mx-auto flex min-h-[70vh] max-w-lg flex-col items-center justify-center gap-4 px-6 text-center">
        <p className="text-[11px] font-semibold tracking-[0.2em] text-[#D9A51C] uppercase">
          Order placed
        </p>
        <h1 className="font-[family-name:var(--font-display)] text-3xl font-bold text-[#2B1A15]">
          #{confirmation.order_number}
        </h1>
        <p className="text-sm text-[#806D63]">
          Total {formatCurrency(confirmation.total)}. We&apos;ll take it from
          here.
        </p>
        {confirmation.redirectUrl ? (
          <p className="text-xs text-[#806D63]">
            Completing payment in your wallet…
          </p>
        ) : null}
        <Link
          href={basePath}
          className="mt-2 rounded-full bg-[#D9A51C] px-6 py-3 text-sm font-bold text-[#1A100C]"
        >
          Back to {restaurant.name}
        </Link>
      </div>
    );
  }

  const cartPanel = (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between border-b border-[#E9DED5] px-4 py-3">
        <h2 className="text-sm font-bold text-[#2B1A15]">Your cart</h2>
        <span className="text-xs text-[#806D63]">{itemCount} items</span>
      </div>
      <div className="min-h-0 flex-1 space-y-3 overflow-y-auto px-4 py-3">
        {lines.length === 0 ? (
          <p className="py-8 text-center text-sm text-[#806D63]">
            Add something delicious.
          </p>
        ) : (
          lines.map((line) => {
            const isReward = line.loyalty_reward_id != null;
            return (
              <div
                key={line.key}
                className="rounded-2xl border border-[#E9DED5] bg-white p-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-sm font-bold text-[#2B1A15]">
                      {line.menu_item.name}
                    </p>
                    {isReward ? (
                      <p className="mt-0.5 text-[11px] font-semibold text-[#D9A51C]">
                        Reward · {line.loyalty_points_cost ?? 0} pts
                      </p>
                    ) : line.selected_modifiers.length ? (
                      <p className="mt-0.5 text-[11px] text-[#806D63]">
                        {line.selected_modifiers.map((m) => m.name).join(", ")}
                      </p>
                    ) : null}
                  </div>
                  <button
                    type="button"
                    onClick={() => removeLine(line.key)}
                    className="text-[#806D63] hover:text-[#D9362B]"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
                <div className="mt-2 flex items-center justify-between">
                  {isReward ? (
                    <span className="text-xs font-semibold text-[#806D63]">
                      Qty 1
                    </span>
                  ) : (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setQuantity(line.key, line.quantity - 1)}
                        className="rounded-full border border-[#E9DED5] p-1"
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                      <span className="w-5 text-center text-sm font-bold">
                        {line.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => setQuantity(line.key, line.quantity + 1)}
                        className="rounded-full border border-[#E9DED5] p-1"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  )}
                  <span className="text-sm font-semibold text-[#3A2018]">
                    {isReward
                      ? "FREE"
                      : formatCurrency(line.unit_price * line.quantity)}
                  </span>
                </div>
              </div>
            );
          })
        )}
      </div>
      <div className="space-y-2 border-t border-[#E9DED5] px-4 py-4">
        <div className="flex justify-between text-sm">
          <span className="text-[#806D63]">Subtotal</span>
          <span className="font-bold text-[#2B1A15]">
            {formatCurrency(subtotal)}
          </span>
        </div>
        {restaurant.min_order_amount > 0 ? (
          <p
            className={cn(
              "text-[11px]",
              belowMin ? "text-[#D9362B]" : "text-[#806D63]"
            )}
          >
            Min order {formatCurrency(restaurant.min_order_amount)}
          </p>
        ) : null}
        <button
          type="button"
          disabled={!itemCount || belowMin}
          onClick={goCheckout}
          className="flex w-full items-center justify-center gap-2 rounded-full bg-[#D9A51C] px-4 py-3 text-sm font-bold text-[#1A100C] disabled:opacity-50"
        >
          <ShoppingBag className="h-4 w-4" />
          {step === "checkout" ? "Review order" : "Checkout"}
        </button>
      </div>
    </div>
  );

  const applyFulfillment = (prefs: FulfillmentPrefs) => {
    setFulfillment(prefs);
    setOrderType(prefs.orderType);
    if (prefs.orderType === "delivery") {
      setNewAddress({
        line1: prefs.address_line_1 || "",
        line2: prefs.address_line_2 || "",
        city: prefs.city || "Faisalabad",
      });
      setAddressId(null);
    }
    setFulfillOpen(false);
  };

  return (
    <div className="min-h-screen overflow-x-hidden bg-[#FFFCF7] text-[#2B1A15]">
      <header className="sticky top-0 z-40 border-b border-[#E9DED5] bg-[#FFFCF7]/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3">
          <div className="flex min-w-0 items-center gap-3">
            <Link
              href={basePath}
              className="shrink-0 rounded-full border border-[#E9DED5] bg-white p-2"
              aria-label="Back"
            >
              <ArrowLeft className="h-4 w-4" />
            </Link>
            <div className="min-w-0">
              <h1 className="truncate font-[family-name:var(--font-display)] text-lg font-bold leading-tight">
                {restaurant.name}
              </h1>
              <p className="text-[10px] font-semibold tracking-[0.18em] text-[#D9A51C] uppercase">
                Order now
              </p>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={() => setFulfillOpen(true)}
              className="flex max-w-[11rem] flex-col items-start rounded-2xl border border-[#E9DED5] bg-white px-3 py-1.5 text-left sm:max-w-[14rem]"
            >
              <span className="inline-flex items-center gap-0.5 text-xs font-bold capitalize text-[#2B1A15]">
                {orderType === "delivery" ? "Delivery to" : "Pickup at"}
                <ChevronDown className="h-3.5 w-3.5 text-[#806D63]" />
              </span>
              <span className="mt-0.5 line-clamp-1 w-full text-[10px] leading-tight text-[#806D63]">
                {fulfillmentSummary}
              </span>
            </button>
            {customer ? (
              <button
                type="button"
                title="View profile"
                onClick={() => setProfileOpen(true)}
                className="flex max-w-[10rem] flex-col items-start rounded-2xl border border-[#E9DED5] bg-white px-3 py-1.5 text-left sm:max-w-[12rem]"
              >
                <span className="inline-flex items-center gap-1 text-[10px] font-semibold tracking-wide text-[#806D63] uppercase">
                  <User className="h-3 w-3" />
                  Profile
                </span>
                <span className="mt-0.5 line-clamp-1 w-full text-xs font-bold text-[#2B1A15]">
                  {customer.full_name || customer.email}
                </span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => openAuth("account")}
                className="rounded-full border border-[#E9DED5] bg-white px-3 py-1.5 text-xs font-semibold whitespace-nowrap text-[#2B1A15]"
              >
                <span className="sm:hidden">Sign in</span>
                <span className="hidden sm:inline">Sign in / Create account</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setMobileCartOpen(true)}
              className="relative inline-flex items-center gap-1.5 rounded-full bg-[#3A2018] px-3 py-2 text-xs font-bold text-white lg:hidden"
            >
              <ShoppingBag className="h-3.5 w-3.5" />
              {itemCount}
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto grid max-w-6xl gap-6 overflow-x-hidden px-4 py-6 lg:grid-cols-[1fr_320px]">
        <div className="min-w-0">
          {step === "menu" ? (
            <>
              {featuredVoucher ? (
                <motion.div
                  initial={{ opacity: 0, y: -8 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="mb-4 flex items-center gap-3 overflow-hidden rounded-2xl border border-[#D9A51C]/40 bg-gradient-to-r from-[#D9A51C]/20 to-[#FFFCF7] px-4 py-3"
                >
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#D9A51C] text-[#1A100C]">
                    <Tag className="h-4 w-4" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-bold text-[#2B1A15]">
                      Use code{" "}
                      <span className="font-mono tracking-wide text-[#3A2018]">
                        {featuredVoucher.code}
                      </span>
                    </p>
                    <p className="truncate text-[11px] text-[#806D63]">
                      {featuredVoucher.description ||
                        formatVoucherOffer(featuredVoucher)}
                      {featuredVoucher.min_subtotal > 0
                        ? ` · min ${formatCurrency(featuredVoucher.min_subtotal)}`
                        : ""}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setVoucher(featuredVoucher.code);
                      setVoucherDiscount(0);
                      setVoucherMsg(`Code ${featuredVoucher.code} ready at checkout`);
                    }}
                    className="shrink-0 rounded-full bg-[#3A2018] px-3 py-1.5 text-[11px] font-bold text-white"
                  >
                    Apply
                  </button>
                </motion.div>
              ) : null}

              <div className="mb-4 flex flex-wrap gap-2">
                {activeCategories.map((c, i) => (
                  <motion.button
                    key={c.id}
                    type="button"
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: Math.min(i, 10) * 0.03, duration: 0.28 }}
                    whileTap={{ scale: 0.96 }}
                    onClick={() => setCategoryId(c.id)}
                    className={cn(
                      "rounded-full px-3.5 py-2 text-xs font-bold transition",
                      effectiveCategory === c.id
                        ? "bg-[#3A2018] text-white"
                        : "border border-[#E9DED5] bg-white text-[#3A2018]"
                    )}
                  >
                    {c.name}
                  </motion.button>
                ))}
              </div>

              {menuLoading ? (
                <p className="py-16 text-center text-sm text-[#806D63]">
                  Loading menu…
                </p>
              ) : (
                <AnimatePresence mode="wait">
                  <motion.div
                    key={effectiveCategory ?? "all"}
                    initial={{ opacity: 0, y: 14 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.28 }}
                    className="grid gap-3 sm:grid-cols-2"
                  >
                    {visibleItems.map((item, i) => {
                      const img = mediaUrl(item.image_url) || links.coverUrl;
                      return (
                        <motion.div
                          key={item.id}
                          initial={{ opacity: 0, y: 16 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{
                            delay: Math.min(i, 8) * 0.04,
                            duration: 0.3,
                          }}
                          className="group relative flex gap-3 overflow-hidden rounded-2xl border border-[#E9DED5] bg-white p-2.5 text-left shadow-sm transition hover:border-[#D9A51C]/50"
                        >
                          <button
                            type="button"
                            onClick={() => setSheetItem(item)}
                            className="flex min-w-0 flex-1 gap-3 text-left"
                          >
                            <div className="h-24 w-24 shrink-0 overflow-hidden rounded-xl bg-[#F5EDE4]">
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img
                                src={img}
                                alt=""
                                className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                              />
                            </div>
                            <div className="min-w-0 flex-1 py-1 pr-8">
                              <p className="truncate font-bold text-[#2B1A15]">
                                {item.name}
                              </p>
                              <p className="mt-0.5 line-clamp-2 text-xs text-[#806D63]">
                                {item.description}
                              </p>
                              <p className="mt-2 text-sm font-bold text-[#3A2018]">
                                {formatCurrency(Number(item.price))}
                              </p>
                            </div>
                          </button>
                          <button
                            type="button"
                            aria-label={`Quick add ${item.name}`}
                            onClick={(e) => quickAdd(item, e)}
                            className="absolute right-2.5 bottom-2.5 flex h-8 w-8 items-center justify-center rounded-full bg-[#D9A51C] text-[#1A100C] shadow-sm transition hover:brightness-105 active:scale-95"
                          >
                            <Plus className="h-4 w-4" strokeWidth={2.5} />
                          </button>
                        </motion.div>
                      );
                    })}
                  </motion.div>
                </AnimatePresence>
              )}
            </>
          ) : (
            <div className="mx-auto max-w-xl space-y-5 rounded-3xl border border-[#E9DED5] bg-white p-5 shadow-sm sm:p-6">
              <button
                type="button"
                onClick={() => setStep("menu")}
                className="text-xs font-semibold text-[#806D63] hover:text-[#2B1A15]"
              >
                ← Back to menu
              </button>
              <h2 className="font-[family-name:var(--font-display)] text-2xl font-bold">
                Checkout
              </h2>

              <div className="flex gap-2 rounded-2xl bg-[#F5EDE4] p-1">
                {(["pickup", "delivery"] as const).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setOrderType(t)}
                    className={cn(
                      "flex-1 rounded-xl py-2.5 text-sm font-bold capitalize",
                      orderType === t
                        ? "bg-[#3A2018] text-white"
                        : "text-[#3A2018]"
                    )}
                  >
                    {t}
                  </button>
                ))}
              </div>

              {orderType === "delivery" ? (
                <div className="space-y-3">
                  <p className="text-xs font-semibold text-[#806D63]">
                    Delivery · fee {formatCurrency(deliveryFee)}
                    {restaurant.estimated_delivery_minutes
                      ? ` · ~${restaurant.estimated_delivery_minutes} min`
                      : ""}
                  </p>
                  {addresses.length > 0 ? (
                    <div className="space-y-2">
                      <select
                        value={addressId ?? ""}
                        onChange={(e) =>
                          setAddressId(
                            e.target.value ? Number(e.target.value) : null
                          )
                        }
                        className="w-full rounded-xl border border-[#E9DED5] bg-[#FFFCF7] px-3 py-2.5 text-sm"
                      >
                        <option value="">New address…</option>
                        {addresses.map((a) => (
                          <option key={a.id} value={a.id}>
                            {a.is_default ? "★ " : ""}
                            {a.address_line_1}, {a.city}
                          </option>
                        ))}
                      </select>
                      {addressId && selectedAddress && !selectedAddress.is_default ? (
                        <button
                          type="button"
                          disabled={defaultBusy}
                          onClick={() => void makeDefaultAddress()}
                          className="text-xs font-semibold text-[#D9A51C] hover:underline disabled:opacity-60"
                        >
                          {defaultBusy ? "Saving…" : "Set as default address"}
                        </button>
                      ) : null}
                    </div>
                  ) : null}
                  {!addressId ? (
                    <div className="space-y-2">
                      <input
                        placeholder="Street address"
                        value={newAddress.line1}
                        onChange={(e) =>
                          setNewAddress((s) => ({
                            ...s,
                            line1: e.target.value,
                          }))
                        }
                        className="w-full rounded-xl border border-[#E9DED5] bg-[#FFFCF7] px-3 py-2.5 text-sm"
                      />
                      <input
                        placeholder="Apartment / landmark (optional)"
                        value={newAddress.line2}
                        onChange={(e) =>
                          setNewAddress((s) => ({
                            ...s,
                            line2: e.target.value,
                          }))
                        }
                        className="w-full rounded-xl border border-[#E9DED5] bg-[#FFFCF7] px-3 py-2.5 text-sm"
                      />
                      <input
                        placeholder="City"
                        value={newAddress.city}
                        onChange={(e) =>
                          setNewAddress((s) => ({
                            ...s,
                            city: e.target.value,
                          }))
                        }
                        className="w-full rounded-xl border border-[#E9DED5] bg-[#FFFCF7] px-3 py-2.5 text-sm"
                      />
                    </div>
                  ) : null}
                  <label className="block text-xs font-semibold text-[#3A2018]">
                    Tip (optional)
                    <input
                      type="number"
                      min={0}
                      value={tip || ""}
                      onChange={(e) => setTip(Number(e.target.value) || 0)}
                      className="mt-1.5 w-full rounded-xl border border-[#E9DED5] bg-[#FFFCF7] px-3 py-2.5 text-sm"
                    />
                  </label>
                </div>
              ) : (
                <p className="rounded-2xl bg-[#F5EDE4] px-4 py-3 text-sm text-[#3A2018]">
                  Pickup at {links.address}
                </p>
              )}

              <label className="block text-xs font-semibold text-[#3A2018]">
                Kitchen notes
                <textarea
                  value={instructions}
                  onChange={(e) => setInstructions(e.target.value)}
                  rows={2}
                  className="mt-1.5 w-full rounded-xl border border-[#E9DED5] bg-[#FFFCF7] px-3 py-2 text-sm"
                />
              </label>

              <div>
                <p className="text-xs font-semibold text-[#3A2018]">
                  Voucher code
                </p>
                <div className="mt-1.5 flex gap-2">
                  <input
                    value={voucher}
                    onChange={(e) => {
                      setVoucher(e.target.value);
                      setVoucherDiscount(0);
                      setVoucherMsg("");
                    }}
                    className="min-w-0 flex-1 rounded-xl border border-[#E9DED5] bg-[#FFFCF7] px-3 py-2.5 text-sm"
                    placeholder="Optional"
                  />
                  <button
                    type="button"
                    disabled={voucherBusy || !voucher.trim()}
                    onClick={() => void applyVoucher()}
                    className="shrink-0 rounded-xl border border-[#E9DED5] bg-white px-3 py-2 text-xs font-bold text-[#3A2018] disabled:opacity-50"
                  >
                    {voucherBusy ? "…" : "Apply"}
                  </button>
                </div>
                {voucherMsg ? (
                  <p
                    className={cn(
                      "mt-1.5 text-[11px]",
                      voucherDiscount > 0
                        ? "text-[#2F6B3A]"
                        : "text-[#806D63]"
                    )}
                  >
                    {voucherMsg}
                  </p>
                ) : null}
              </div>

              <div>
                <p className="text-xs font-semibold text-[#806D63]">Payment</p>
                <div className="mt-2 space-y-2">
                  {payMethods.methods.map((m) => (
                    <label
                      key={m}
                      className={cn(
                        "flex cursor-pointer items-center gap-3 rounded-xl border px-3 py-3 text-sm",
                        paymentMethod === m
                          ? "border-[#D9A51C] bg-[#D9A51C]/10"
                          : "border-[#E9DED5] bg-[#FFFCF7]"
                      )}
                    >
                      <input
                        type="radio"
                        name="pay"
                        checked={paymentMethod === m}
                        onChange={() => setPaymentMethod(m)}
                        className="accent-[#D9A51C]"
                      />
                      <span className="font-semibold text-[#2B1A15]">
                        {paymentMethodLabel(m)}
                      </span>
                    </label>
                  ))}
                </div>
              </div>

              {(paymentMethod === "jazzcash_transfer" ||
                paymentMethod === "easypaisa_transfer") && (
                <div className="space-y-2 rounded-2xl border border-[#E9DED5] bg-[#F5EDE4]/60 p-4">
                  {payMethods.details[paymentMethod] ? (
                    <p className="text-sm text-[#3A2018]">
                      Transfer to{" "}
                      <strong>
                        {payMethods.details[paymentMethod]?.account_title}
                      </strong>
                      <br />
                      <span className="font-mono text-xs">
                        {payMethods.details[paymentMethod]?.account_number}
                      </span>
                    </p>
                  ) : null}
                  <input
                    placeholder="Transfer reference"
                    value={transferRef}
                    onChange={(e) => setTransferRef(e.target.value)}
                    className="w-full rounded-xl border border-[#E9DED5] bg-white px-3 py-2.5 text-sm"
                  />
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) =>
                      setProofFile(e.target.files?.[0] || null)
                    }
                    className="w-full text-xs text-[#806D63]"
                  />
                </div>
              )}

              <div className="space-y-1 border-t border-[#E9DED5] pt-3 text-sm">
                <div className="flex justify-between">
                  <span className="text-[#806D63]">Subtotal</span>
                  <span>{formatCurrency(subtotal)}</span>
                </div>
                {deliveryFee > 0 ? (
                  <div className="flex justify-between">
                    <span className="text-[#806D63]">Delivery</span>
                    <span>{formatCurrency(deliveryFee)}</span>
                  </div>
                ) : null}
                {taxAmount > 0 ? (
                  <div className="flex justify-between">
                    <span className="text-[#806D63]">
                      Tax ({Number((taxRate * 100).toFixed(2))}%)
                    </span>
                    <span>{formatCurrency(taxAmount)}</span>
                  </div>
                ) : null}
                {tipAmount > 0 ? (
                  <div className="flex justify-between">
                    <span className="text-[#806D63]">Tip</span>
                    <span>{formatCurrency(tipAmount)}</span>
                  </div>
                ) : null}
                {voucherDiscount > 0 ? (
                  <div className="flex justify-between text-[#2F6B3A]">
                    <span>Voucher</span>
                    <span>−{formatCurrency(voucherDiscount)}</span>
                  </div>
                ) : null}
                <div className="flex justify-between pt-1 text-base font-bold">
                  <span>Total</span>
                  <span>{formatCurrency(estimatedTotal)}</span>
                </div>
              </div>

              {error ? (
                <p className="rounded-xl bg-[#D9362B]/10 px-3 py-2 text-xs font-medium text-[#D9362B]">
                  {error}
                </p>
              ) : null}

              <button
                type="button"
                disabled={placing || !itemCount}
                onClick={() => void place()}
                className="flex w-full items-center justify-center rounded-full bg-[#D9A51C] px-5 py-3.5 text-sm font-bold text-[#1A100C] disabled:opacity-60"
              >
                {placing ? "Placing order…" : "Place order"}
              </button>
            </div>
          )}
        </div>

        <aside className="hidden h-[calc(100vh-6rem)] sticky top-20 overflow-hidden rounded-3xl border border-[#E9DED5] bg-white shadow-sm lg:block">
          {cartPanel}
        </aside>
      </div>

      {mobileCartOpen ? (
        <div className="fixed inset-0 z-[70] lg:hidden">
          <button
            type="button"
            className="absolute inset-0 bg-[#1A100C]/50"
            onClick={() => setMobileCartOpen(false)}
          />
          <div className="absolute inset-x-0 bottom-0 max-h-[80vh] overflow-hidden rounded-t-3xl border border-[#E9DED5] bg-white">
            {cartPanel}
          </div>
        </div>
      ) : null}

      <OrderItemSheet
        item={sheetItem}
        open={Boolean(sheetItem)}
        onClose={() => setSheetItem(null)}
        onAdd={(item, mods, qty, notes) => addItem(item, mods, qty, notes)}
      />

      <CustomerAuthGate
        open={authOpen}
        onClose={() => setAuthOpen(false)}
        onAuthenticated={(p) => void afterAuth(p)}
        restaurantName={restaurant.name}
        restaurantId={restaurant.id}
        fulfillment={fulfillment}
        pickupAddressFallback={
          links.address || `Pickup at ${restaurant.name}`
        }
        intent={authIntent}
      />

      <CustomerProfileModal
        open={profileOpen}
        customer={customer}
        restaurantName={restaurant.name}
        onClose={() => setProfileOpen(false)}
        onSignOut={() => {
          void customerLogout();
          setCustomer(null);
          setAddresses([]);
        }}
        reservedPoints={rewardPointsReserved}
        onAddRewardToCart={(item, rewardId, pointsCost) => {
          addRewardItem(item, rewardId, pointsCost);
        }}
        onAfterAddReward={() => {
          setProfileOpen(false);
          setMobileCartOpen(true);
        }}
      />

      <FulfillmentGateModal
        open={fulfillOpen}
        required={!fulfillment}
        autoLocate={!fulfillment}
        onClose={() => setFulfillOpen(false)}
        onComplete={applyFulfillment}
      />
    </div>
  );
}
