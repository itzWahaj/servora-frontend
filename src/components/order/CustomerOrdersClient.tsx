"use client";

import { useEffect, useState } from "react";
import { motion } from "motion/react";
import { useShopShell } from "@/components/order/shop-shell-context";
import {
  fetchCustomerActiveOrders,
  fetchCustomerOrders,
  type CustomerOrderSummary,
} from "@/lib/customer-order-api";
import { isCustomerSignedIn } from "@/lib/customer-session";
import { formatCurrency } from "@/lib/utils";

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
  const { customer, openAuth } = useShopShell();
  const [activeOrders, setActiveOrders] = useState<CustomerOrderSummary[]>([]);
  const [pastOrders, setPastOrders] = useState<CustomerOrderSummary[]>([]);
  const [loading, setLoading] = useState(true);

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
        openAuth("account");
        return;
      }
      try {
        await loadOrders();
      } catch {
        if (!cancelled) openAuth("account");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [customer?.id, openAuth]);

  return (
    <motion.main
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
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
  );
}
