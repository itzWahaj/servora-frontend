"use client";

import React, { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  Gift,
  LogOut,
  Mail,
  Phone,
  ShoppingBag,
  Star,
  User,
  X,
} from "lucide-react";
import {
  fetchCustomerActiveOrders,
  fetchCustomerLoyalty,
  fetchCustomerLoyaltyRewards,
  fetchCustomerOrders,
  redeemCustomerLoyaltyReward,
  type CustomerLoyaltyReward,
  type CustomerOrderSummary,
  type CustomerProfile,
  type LoyaltySummary,
} from "@/lib/customer-order-api";
import { formatCurrency, cn } from "@/lib/utils";
import { mediaUrl } from "@/lib/mediaUrl";
import type { MenuItem } from "@/types";

export type ProfileTab = "profile" | "rewards" | "orders";

type Props = {
  open: boolean;
  customer: CustomerProfile | null;
  restaurantName: string;
  onClose: () => void;
  onSignOut: () => void;
  /** Which section to open from the navbar. */
  initialTab?: ProfileTab;
  /** When set, menu-linked rewards can be added to the cart (order page). */
  onAddRewardToCart?: (
    item: MenuItem,
    rewardId: number,
    pointsCost: number
  ) => void;
  /** Landing / no-cart fallback — send the user to order flow. */
  onGoToOrder?: () => void;
  reservedPoints?: number;
  onAfterAddReward?: () => void;
};

function rewardTitle(reward: CustomerLoyaltyReward) {
  return (
    reward.title?.trim() ||
    reward.menu_item_name?.trim() ||
    "Reward"
  );
}

function statusLabel(status: string) {
  return status.replace(/_/g, " ");
}

function formatWhen(iso: string) {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function CustomerProfileModal({
  open,
  customer,
  restaurantName,
  onClose,
  onSignOut,
  initialTab = "profile",
  onAddRewardToCart,
  onGoToOrder,
  reservedPoints = 0,
  onAfterAddReward,
}: Props) {
  const [tab, setTab] = useState<ProfileTab>(initialTab);
  const [loyalty, setLoyalty] = useState<LoyaltySummary | null>(null);
  const [rewards, setRewards] = useState<CustomerLoyaltyReward[]>([]);
  const [activeOrders, setActiveOrders] = useState<CustomerOrderSummary[]>([]);
  const [pastOrders, setPastOrders] = useState<CustomerOrderSummary[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [busyRewardId, setBusyRewardId] = useState<number | null>(null);
  const [toast, setToast] = useState("");
  const [wasOpen, setWasOpen] = useState(open);
  const [tabFromNav, setTabFromNav] = useState(initialTab);

  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) {
      setTab(initialTab);
      setTabFromNav(initialTab);
      setError("");
      setToast("");
    }
  } else if (open && initialTab !== tabFromNav) {
    setTabFromNav(initialTab);
    setTab(initialTab);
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
    if (!open) return;
    let cancelled = false;
    queueMicrotask(() => {
      if (cancelled) return;
      setLoading(true);
      setError("");
    });
    void (async () => {
      try {
        const [loy, list, active, all] = await Promise.all([
          fetchCustomerLoyalty().catch(() => null),
          fetchCustomerLoyaltyRewards().catch(
            () => [] as CustomerLoyaltyReward[]
          ),
          fetchCustomerActiveOrders().catch(
            () => [] as CustomerOrderSummary[]
          ),
          fetchCustomerOrders().catch(() => [] as CustomerOrderSummary[]),
        ]);
        if (cancelled) return;
        setLoyalty(loy);
        setRewards(list);
        setActiveOrders(active);
        const activeIds = new Set(active.map((o) => o.id));
        setPastOrders(all.filter((o) => !activeIds.has(o.id)).slice(0, 12));
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : "Could not load account data"
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [open]);

  const points =
    loyalty?.loyalty_points ?? customer?.loyalty_points ?? 0;
  const availablePoints = Math.max(0, points - reservedPoints);
  const tier = loyalty?.loyalty_tier ?? customer?.loyalty_tier ?? "Member";

  const sortedRewards = useMemo(
    () =>
      [...rewards].sort((a, b) => {
        const aOk = availablePoints >= a.points_cost ? 0 : 1;
        const bOk = availablePoints >= b.points_cost ? 0 : 1;
        if (aOk !== bOk) return aOk - bOk;
        return a.points_cost - b.points_cost;
      }),
    [rewards, availablePoints]
  );

  if (!open || !customer) return null;

  const initials = (customer.full_name || customer.email || "?")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");

  const claimReward = async (reward: CustomerLoyaltyReward) => {
    const name = rewardTitle(reward);
    setError("");
    setToast("");

    if (availablePoints < reward.points_cost) {
      setError(
        `You’re ${reward.points_cost - availablePoints} points away from “${name}”.`
      );
      return;
    }

    if (reward.menu_item_id != null) {
      if (!onAddRewardToCart) {
        onGoToOrder?.();
        onClose();
        return;
      }
      const item: MenuItem = {
        id: reward.menu_item_id,
        category_id: 0,
        name: reward.menu_item_name?.trim() || name,
        description: reward.description?.trim() || "",
        price: 0,
        image_url: reward.image_url || "",
        is_available: true,
        is_featured: false,
        prep_time_minutes: 0,
        sort_order: 0,
        allergens: [],
        tags: [],
        modifiers: [],
      };
      onAddRewardToCart(item, reward.id, reward.points_cost);
      setToast(`“${name}” added to cart — free with ${reward.points_cost} pts.`);
      onAfterAddReward?.();
      return;
    }

    setBusyRewardId(reward.id);
    try {
      const result = await redeemCustomerLoyaltyReward(reward.id);
      setLoyalty((prev) =>
        prev
          ? { ...prev, loyalty_points: result.loyalty_points }
          : {
              loyalty_points: result.loyalty_points,
              loyalty_tier: tier,
              orders_count: customer.orders_count ?? 0,
              lifetime_spend: customer.lifetime_spend ?? 0,
              favorites_count: customer.favorites_count ?? 0,
              points_per_rupees: 100,
            }
      );
      setToast(result.message || `Redeemed “${name}”. Enjoy!`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not redeem reward");
    } finally {
      setBusyRewardId(null);
    }
  };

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
              Your account
            </h2>
            <p className="mt-1 text-xs text-[#806D63]">
              Profile, loyalty rewards, and recent orders.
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

        <div className="flex gap-1 border-b border-[#E9DED5] px-3 pt-3 sm:px-5">
          {(
            [
              { id: "profile", label: "Profile", icon: User },
              { id: "rewards", label: "Rewards", icon: Gift },
              { id: "orders", label: "Orders", icon: ShoppingBag },
            ] as const
          ).map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => {
                setTab(id);
                setError("");
              }}
              className={cn(
                "relative flex flex-1 items-center justify-center gap-1.5 rounded-t-xl px-2 py-2.5 text-xs font-semibold transition-colors sm:text-sm",
                tab === id
                  ? "text-[#2B1A15]"
                  : "text-[#806D63] hover:text-[#2B1A15]"
              )}
            >
              {tab === id ? (
                <motion.span
                  layoutId="profile-tab-pill"
                  className="absolute inset-0 rounded-t-xl bg-white shadow-[0_-1px_0_#E9DED5]"
                  transition={{ type: "spring", stiffness: 420, damping: 32 }}
                />
              ) : null}
              <Icon className="relative z-10 h-3.5 w-3.5" />
              <span className="relative z-10">{label}</span>
            </button>
          ))}
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-5">
          {loading ? (
            <p className="py-10 text-center text-sm text-[#806D63]">
              Loading your account…
            </p>
          ) : (
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={tab}
                initial={{ opacity: 0, x: 12 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -12 }}
                transition={{ duration: 0.2 }}
                className="space-y-4"
              >
                {tab === "profile" ? (
                  <>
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

                    <button
                      type="button"
                      onClick={() => setTab("rewards")}
                      className="w-full rounded-2xl bg-[#3A2018] px-4 py-4 text-left text-white"
                    >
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
                        {loyalty?.orders_count ?? customer.orders_count ?? 0}{" "}
                        orders ·{" "}
                        {formatCurrency(
                          loyalty?.lifetime_spend ??
                            customer.lifetime_spend ??
                            0
                        )}{" "}
                        spent
                        {reservedPoints > 0
                          ? ` · ${reservedPoints} pts in cart`
                          : ""}
                      </p>
                      <p className="mt-2 text-xs font-semibold text-[#D9A51C]">
                        Browse rewards →
                      </p>
                    </button>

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
                  </>
                ) : null}

                {tab === "rewards" ? (
                  <>
                    <div className="rounded-2xl border border-[#D9A51C]/35 bg-[#D9A51C]/15 px-4 py-3">
                      <p className="text-[10px] font-semibold tracking-wide text-[#806D63] uppercase">
                        Available points
                      </p>
                      <p className="mt-0.5 text-xl font-bold text-[#2B1A15]">
                        {availablePoints} pts
                        <span className="ml-2 text-xs font-medium text-[#806D63]">
                          {tier}
                        </span>
                      </p>
                      <p className="mt-1 text-[11px] text-[#806D63]">
                        Menu rewards go in your cart free — points come off when
                        you place the order.
                      </p>
                    </div>

                    {sortedRewards.length === 0 ? (
                      <p className="rounded-2xl border border-dashed border-[#E9DED5] px-4 py-8 text-center text-sm text-[#806D63]">
                        Keep ordering — tasty rewards will show up soon.
                      </p>
                    ) : (
                      <ul className="space-y-2">
                        {sortedRewards.map((reward) => {
                          const canClaim =
                            availablePoints >= reward.points_cost;
                          const img = mediaUrl(reward.image_url);
                          return (
                            <li
                              key={reward.id}
                              className={cn(
                                "flex gap-3 rounded-2xl border bg-white p-3",
                                canClaim
                                  ? "border-[#E9DED5]"
                                  : "border-[#E9DED5] opacity-70"
                              )}
                            >
                              <div className="h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-[#F5EDE4]">
                                {img ? (
                                  // eslint-disable-next-line @next/next/no-img-element
                                  <img
                                    src={img}
                                    alt=""
                                    className="h-full w-full object-cover"
                                  />
                                ) : (
                                  <div className="flex h-full items-center justify-center">
                                    <Gift className="h-5 w-5 text-[#D9A51C]" />
                                  </div>
                                )}
                              </div>
                              <div className="min-w-0 flex-1">
                                <p className="truncate text-sm font-bold text-[#2B1A15]">
                                  {rewardTitle(reward)}
                                </p>
                                <p className="mt-0.5 text-xs font-semibold text-[#D9A51C]">
                                  {reward.points_cost} pts
                                  {reward.menu_item_id != null
                                    ? " · add to cart"
                                    : " · instant redeem"}
                                </p>
                                {reward.description?.trim() ? (
                                  <p className="mt-1 line-clamp-2 text-[11px] text-[#806D63]">
                                    {reward.description.trim()}
                                  </p>
                                ) : null}
                                <button
                                  type="button"
                                  disabled={
                                    !canClaim || busyRewardId === reward.id
                                  }
                                  onClick={() => void claimReward(reward)}
                                  className="mt-2 rounded-full bg-[#D9A51C] px-3 py-1.5 text-[11px] font-bold text-[#1A100C] disabled:opacity-50"
                                >
                                  {busyRewardId === reward.id
                                    ? "Please wait…"
                                    : !canClaim
                                      ? "Not enough points"
                                      : reward.menu_item_id != null
                                        ? onAddRewardToCart
                                          ? "Add to cart"
                                          : "Order to claim"
                                        : "Redeem"}
                                </button>
                              </div>
                            </li>
                          );
                        })}
                      </ul>
                    )}
                  </>
                ) : null}

                {tab === "orders" ? (
                  <>
                    {activeOrders.length > 0 ? (
                      <section className="space-y-2">
                        <h3 className="text-[10px] font-semibold tracking-[0.16em] text-[#806D63] uppercase">
                          Active
                        </h3>
                        {activeOrders.map((order) => (
                          <article
                            key={order.id}
                            className="rounded-2xl border border-[#D9A51C]/40 bg-white px-4 py-3"
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div>
                                <p className="text-sm font-bold text-[#2B1A15]">
                                  #{order.order_number}
                                </p>
                                <p className="mt-0.5 text-[11px] capitalize text-[#806D63]">
                                  {statusLabel(order.status)} ·{" "}
                                  {order.order_type}
                                </p>
                              </div>
                              <p className="text-sm font-bold text-[#2B1A15]">
                                {formatCurrency(order.total)}
                              </p>
                            </div>
                            <p className="mt-2 line-clamp-2 text-xs text-[#806D63]">
                              {order.items.length
                                ? order.items
                                    .map(
                                      (i) => `${i.quantity}× ${i.item_name}`
                                    )
                                    .join(", ")
                                : "Order in progress"}
                            </p>
                          </article>
                        ))}
                      </section>
                    ) : null}

                    <section className="space-y-2">
                      <h3 className="text-[10px] font-semibold tracking-[0.16em] text-[#806D63] uppercase">
                        Recent orders
                      </h3>
                      {pastOrders.length === 0 && activeOrders.length === 0 ? (
                        <p className="rounded-2xl border border-dashed border-[#E9DED5] px-4 py-8 text-center text-sm text-[#806D63]">
                          No orders yet — your next meal starts the story.
                        </p>
                      ) : pastOrders.length === 0 ? (
                        <p className="text-xs text-[#806D63]">
                          No past orders yet.
                        </p>
                      ) : (
                        pastOrders.map((order) => (
                          <article
                            key={order.id}
                            className="rounded-2xl border border-[#E9DED5] bg-white px-4 py-3"
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div>
                                <p className="text-sm font-bold text-[#2B1A15]">
                                  #{order.order_number}
                                </p>
                                <p className="mt-0.5 text-[11px] text-[#806D63]">
                                  {formatWhen(order.placed_at)} ·{" "}
                                  <span className="capitalize">
                                    {statusLabel(order.status)}
                                  </span>
                                </p>
                              </div>
                              <p className="text-sm font-bold text-[#2B1A15]">
                                {formatCurrency(order.total)}
                              </p>
                            </div>
                            <p className="mt-2 line-clamp-2 text-xs text-[#806D63]">
                              {order.items.length
                                ? order.items
                                    .map(
                                      (i) => `${i.quantity}× ${i.item_name}`
                                    )
                                    .join(", ")
                                : "—"}
                            </p>
                            {order.loyalty_points_awarded > 0 ? (
                              <p className="mt-1 text-[11px] font-semibold text-[#D9A51C]">
                                +{order.loyalty_points_awarded} pts earned
                              </p>
                            ) : null}
                          </article>
                        ))
                      )}
                    </section>
                  </>
                ) : null}
              </motion.div>
            </AnimatePresence>
          )}

          {error ? (
            <p className="mt-4 rounded-xl bg-[#D9362B]/10 px-3 py-2 text-xs font-medium text-[#D9362B]">
              {error}
            </p>
          ) : null}
          {toast ? (
            <p className="mt-4 rounded-xl bg-[#D9A51C]/20 px-3 py-2 text-xs font-medium text-[#3A2018]">
              {toast}
            </p>
          ) : null}
        </div>
      </motion.div>
    </div>
  );
}
