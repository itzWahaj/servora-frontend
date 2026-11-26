"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "motion/react";
import { Gift } from "lucide-react";
import { useTenantPublic } from "@/lib/tenant-public-context";
import { useCustomerCart } from "@/lib/customer-cart";
import {
  customerLogout,
  fetchCustomerLoyalty,
  fetchCustomerLoyaltyRewards,
  fetchCustomerMe,
  redeemCustomerLoyaltyReward,
  type CustomerLoyaltyReward,
  type CustomerProfile,
  type LoyaltySummary,
} from "@/lib/customer-order-api";
import { isCustomerSignedIn } from "@/lib/customer-session";
import { formatCurrency, cn } from "@/lib/utils";
import { mediaUrl } from "@/lib/mediaUrl";
import type { MenuItem } from "@/types";
import { CustomerAccountChrome } from "@/components/order/CustomerAccountChrome";
import { CustomerAuthGate } from "@/components/order/CustomerAuthGate";
import { CustomerProfileModal } from "@/components/order/CustomerProfileModal";
import {
  getFulfillmentPrefs,
  type FulfillmentPrefs,
} from "@/lib/fulfillment-prefs";

function rewardTitle(reward: CustomerLoyaltyReward) {
  return reward.title?.trim() || reward.menu_item_name?.trim() || "Reward";
}

export function CustomerRewardsClient() {
  const { restaurant, links, basePath } = useTenantPublic();
  const router = useRouter();
  const { addRewardItem, rewardPointsReserved } = useCustomerCart();
  const [customer, setCustomer] = useState<CustomerProfile | null>(null);
  const [loyalty, setLoyalty] = useState<LoyaltySummary | null>(null);
  const [rewards, setRewards] = useState<CustomerLoyaltyReward[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");
  const [busyRewardId, setBusyRewardId] = useState<number | null>(null);
  const [authOpen, setAuthOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [fulfillment, setFulfillment] = useState<FulfillmentPrefs | null>(null);

  useEffect(() => {
    setFulfillment(getFulfillmentPrefs(restaurant.id));
  }, [restaurant.id]);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      if (!isCustomerSignedIn()) {
        setLoading(false);
        setAuthOpen(true);
        return;
      }
      try {
        const me = await fetchCustomerMe();
        if (cancelled) return;
        setCustomer(me);
        const [loy, list] = await Promise.all([
          fetchCustomerLoyalty().catch(() => null),
          fetchCustomerLoyaltyRewards().catch(
            () => [] as CustomerLoyaltyReward[]
          ),
        ]);
        if (cancelled) return;
        setLoyalty(loy);
        setRewards(list);
      } catch {
        if (!cancelled) {
          setCustomer(null);
          setAuthOpen(true);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const points =
    loyalty?.loyalty_points ?? customer?.loyalty_points ?? 0;
  const availablePoints = Math.max(0, points - rewardPointsReserved);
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
      addRewardItem(item, reward.id, reward.points_cost);
      setToast(`“${name}” added to cart — free with ${reward.points_cost} pts.`);
      window.setTimeout(() => router.push(`${basePath}/order`), 500);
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
              orders_count: customer?.orders_count ?? 0,
              lifetime_spend: customer?.lifetime_spend ?? 0,
              favorites_count: customer?.favorites_count ?? 0,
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
    <div className="min-h-screen bg-[#FFFCF7] text-[#2B1A15]">
      <CustomerAccountChrome
        title="Rewards"
        subtitle="Free meals for your points"
        customer={customer}
        active="rewards"
        onOpenProfile={() => setProfileOpen(true)}
        onOpenAuth={() => setAuthOpen(true)}
      />

      <motion.main
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
        className="mx-auto max-w-3xl px-4 py-6"
      >
        {loading ? (
          <p className="py-16 text-center text-sm text-[#806D63]">
            Loading rewards…
          </p>
        ) : !customer ? (
          <p className="rounded-2xl border border-dashed border-[#E9DED5] px-4 py-12 text-center text-sm text-[#806D63]">
            Sign in to see your loyalty points and rewards.
          </p>
        ) : (
          <div className="space-y-4">
            <div className="rounded-3xl bg-[#3A2018] px-5 py-5 text-white">
              <p className="text-[10px] font-semibold tracking-[0.16em] text-[#D9A51C] uppercase">
                {tier}
              </p>
              <p className="mt-1 text-3xl font-bold">
                {availablePoints}
                <span className="ml-2 text-sm font-semibold text-white/70">
                  pts available
                </span>
              </p>
              <p className="mt-2 text-xs text-white/70">
                {loyalty?.orders_count ?? customer.orders_count ?? 0} orders ·{" "}
                {formatCurrency(
                  loyalty?.lifetime_spend ?? customer.lifetime_spend ?? 0
                )}{" "}
                spent
                {rewardPointsReserved > 0
                  ? ` · ${rewardPointsReserved} pts reserved in cart`
                  : ""}
              </p>
            </div>

            {sortedRewards.length === 0 ? (
              <p className="rounded-2xl border border-dashed border-[#E9DED5] px-4 py-12 text-center text-sm text-[#806D63]">
                Keep ordering — tasty rewards will show up soon.
              </p>
            ) : (
              <ul className="grid gap-3 sm:grid-cols-2">
                {sortedRewards.map((reward, i) => {
                  const canClaim = availablePoints >= reward.points_cost;
                  const img = mediaUrl(reward.image_url);
                  return (
                    <motion.li
                      key={reward.id}
                      initial={{ opacity: 0, y: 12 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: Math.min(i, 8) * 0.04 }}
                      className={cn(
                        "flex gap-3 rounded-2xl border bg-white p-3 shadow-sm",
                        canClaim ? "border-[#E9DED5]" : "border-[#E9DED5] opacity-70"
                      )}
                    >
                      <div className="h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-[#F5EDE4]">
                        {img ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={img}
                            alt=""
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <div className="flex h-full items-center justify-center">
                            <Gift className="h-6 w-6 text-[#D9A51C]" />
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
                          disabled={!canClaim || busyRewardId === reward.id}
                          onClick={() => void claimReward(reward)}
                          className="mt-2 rounded-full bg-[#D9A51C] px-3 py-1.5 text-[11px] font-bold text-[#1A100C] disabled:opacity-50"
                        >
                          {busyRewardId === reward.id
                            ? "Please wait…"
                            : !canClaim
                              ? "Not enough points"
                              : reward.menu_item_id != null
                                ? "Add to cart"
                                : "Redeem"}
                        </button>
                      </div>
                    </motion.li>
                  );
                })}
              </ul>
            )}

            {error ? (
              <p className="rounded-xl bg-[#D9362B]/10 px-3 py-2 text-xs font-medium text-[#D9362B]">
                {error}
              </p>
            ) : null}
            {toast ? (
              <p className="rounded-xl bg-[#D9A51C]/20 px-3 py-2 text-xs font-medium text-[#3A2018]">
                {toast}
              </p>
            ) : null}
          </div>
        )}
      </motion.main>

      <CustomerAuthGate
        open={authOpen}
        onClose={() => setAuthOpen(false)}
        onAuthenticated={(profile) => {
          setCustomer(profile);
          setAuthOpen(false);
          setLoading(true);
          void Promise.all([
            fetchCustomerLoyalty().catch(() => null),
            fetchCustomerLoyaltyRewards().catch(
              () => [] as CustomerLoyaltyReward[]
            ),
          ]).then(([loy, list]) => {
            setLoyalty(loy);
            setRewards(list);
            setLoading(false);
          });
        }}
        restaurantName={restaurant.name}
        restaurantId={restaurant.id}
        fulfillment={fulfillment}
        pickupAddressFallback={
          links.address || `Pickup at ${restaurant.name}`
        }
        intent="account"
      />

      <CustomerProfileModal
        open={profileOpen}
        customer={customer}
        restaurantName={restaurant.name}
        onClose={() => setProfileOpen(false)}
        onSignOut={() => {
          void customerLogout();
          setCustomer(null);
        }}
        reservedPoints={rewardPointsReserved}
      />
    </div>
  );
}
