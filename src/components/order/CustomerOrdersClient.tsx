"use client";

import { useEffect, useState } from "react";
import { motion } from "motion/react";
import { useTenantPublic } from "@/lib/tenant-public-context";
import {
  customerLogout,
  fetchCustomerActiveOrders,
  fetchCustomerMe,
  fetchCustomerOrders,
  type CustomerOrderSummary,
  type CustomerProfile,
} from "@/lib/customer-order-api";
import { isCustomerSignedIn } from "@/lib/customer-session";
import { formatCurrency } from "@/lib/utils";
import { CustomerAccountChrome } from "@/components/order/CustomerAccountChrome";
import { CustomerAuthGate } from "@/components/order/CustomerAuthGate";
import { CustomerProfileModal } from "@/components/order/CustomerProfileModal";
import {
  getFulfillmentPrefs,
  type FulfillmentPrefs,
} from "@/lib/fulfillment-prefs";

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

export function CustomerOrdersClient() {
  const { restaurant, links } = useTenantPublic();
  const [customer, setCustomer] = useState<CustomerProfile | null>(null);
  const [activeOrders, setActiveOrders] = useState<CustomerOrderSummary[]>([]);
  const [pastOrders, setPastOrders] = useState<CustomerOrderSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [authOpen, setAuthOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [fulfillment, setFulfillment] = useState<FulfillmentPrefs | null>(null);

  useEffect(() => {
    setFulfillment(getFulfillmentPrefs(restaurant.id));
  }, [restaurant.id]);

  const loadOrders = async () => {
    const [active, all] = await Promise.all([
      fetchCustomerActiveOrders().catch(() => [] as CustomerOrderSummary[]),
      fetchCustomerOrders().catch(() => [] as CustomerOrderSummary[]),
    ]);
    setActiveOrders(active);
    const activeIds = new Set(active.map((o) => o.id));
    setPastOrders(all.filter((o) => !activeIds.has(o.id)).slice(0, 20));
  };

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
        await loadOrders();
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

  return (
    <div className="min-h-screen bg-[#FFFCF7] text-[#2B1A15]">
      <CustomerAccountChrome
        title="Orders"
        subtitle="Active & recent"
        customer={customer}
        active="orders"
        onOpenProfile={() => setProfileOpen(true)}
        onOpenAuth={() => setAuthOpen(true)}
      />

      <motion.main
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
        className="mx-auto max-w-3xl space-y-6 px-4 py-6"
      >
        {loading ? (
          <p className="py-16 text-center text-sm text-[#806D63]">
            Loading orders…
          </p>
        ) : !customer ? (
          <p className="rounded-2xl border border-dashed border-[#E9DED5] px-4 py-12 text-center text-sm text-[#806D63]">
            Sign in to track active orders and view history.
          </p>
        ) : (
          <>
            <section className="space-y-3">
              <h2 className="text-[10px] font-semibold tracking-[0.16em] text-[#806D63] uppercase">
                Active
              </h2>
              {activeOrders.length === 0 ? (
                <p className="rounded-2xl border border-dashed border-[#E9DED5] px-4 py-8 text-center text-sm text-[#806D63]">
                  No active orders right now.
                </p>
              ) : (
                activeOrders.map((order, i) => (
                  <motion.article
                    key={order.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: Math.min(i, 6) * 0.04 }}
                    className="rounded-2xl border border-[#D9A51C]/40 bg-white px-4 py-3 shadow-sm"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-sm font-bold text-[#2B1A15]">
                          #{order.order_number}
                        </p>
                        <p className="mt-0.5 text-[11px] capitalize text-[#806D63]">
                          {statusLabel(order.status)} · {order.order_type}
                        </p>
                      </div>
                      <p className="text-sm font-bold text-[#2B1A15]">
                        {formatCurrency(order.total)}
                      </p>
                    </div>
                    <p className="mt-2 line-clamp-2 text-xs text-[#806D63]">
                      {order.items.length
                        ? order.items
                            .map((item) => `${item.quantity}× ${item.item_name}`)
                            .join(", ")
                        : "Order in progress"}
                    </p>
                  </motion.article>
                ))
              )}
            </section>

            <section className="space-y-3">
              <h2 className="text-[10px] font-semibold tracking-[0.16em] text-[#806D63] uppercase">
                Recent orders
              </h2>
              {pastOrders.length === 0 ? (
                <p className="rounded-2xl border border-dashed border-[#E9DED5] px-4 py-8 text-center text-sm text-[#806D63]">
                  No past orders yet — your next meal starts the story.
                </p>
              ) : (
                pastOrders.map((order, i) => (
                  <motion.article
                    key={order.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: Math.min(i, 8) * 0.03 }}
                    className="rounded-2xl border border-[#E9DED5] bg-white px-4 py-3 shadow-sm"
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
                            .map((item) => `${item.quantity}× ${item.item_name}`)
                            .join(", ")
                        : "—"}
                    </p>
                    {order.loyalty_points_awarded > 0 ? (
                      <p className="mt-1 text-[11px] font-semibold text-[#D9A51C]">
                        +{order.loyalty_points_awarded} pts earned
                      </p>
                    ) : null}
                  </motion.article>
                ))
              )}
            </section>
          </>
        )}
      </motion.main>

      <CustomerAuthGate
        open={authOpen}
        onClose={() => setAuthOpen(false)}
        onAuthenticated={(profile) => {
          setCustomer(profile);
          setAuthOpen(false);
          setLoading(true);
          void loadOrders().finally(() => setLoading(false));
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
      />
    </div>
  );
}
