"use client";

import { useEffect, useState } from "react";
import { motion } from "motion/react";
import { ChevronRight, X } from "lucide-react";
import { useShopShell } from "@/components/order/shop-shell-context";
import {
  fetchCustomerActiveOrders,
  fetchCustomerOrderDetail,
  fetchCustomerOrders,
  type CustomerOrderDetail,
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

function paymentLabel(method: string) {
  const map: Record<string, string> = {
    cod: "Cash on delivery",
    jazzcash: "JazzCash",
    easypaisa: "Easypaisa",
    jazzcash_transfer: "JazzCash transfer",
    easypaisa_transfer: "Easypaisa transfer",
    card: "Card",
  };
  return map[method] || method.replace(/_/g, " ");
}

function summaryToDetail(order: CustomerOrderSummary): CustomerOrderDetail {
  return {
    ...order,
    payment_status: "pending",
    subtotal: order.total,
    delivery_fee: 0,
    tax_amount: 0,
    discount_amount: 0,
    tip_amount: 0,
  };
}

function OrderCard({
  order,
  accent,
  delay,
  onOpen,
}: {
  order: CustomerOrderSummary;
  accent?: boolean;
  delay: number;
  onOpen: (order: CustomerOrderSummary) => void;
}) {
  return (
    <motion.button
      type="button"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay }}
      onClick={() => onOpen(order)}
      className={
        accent
          ? "w-full rounded-2xl border border-[#D9A51C]/40 bg-white px-4 py-3 text-left shadow-sm transition hover:border-[#D9A51C] hover:shadow-md"
          : "w-full rounded-2xl border border-[#E9DED5] bg-white px-4 py-3 text-left transition hover:border-[#D9A51C]/50 hover:shadow-sm"
      }
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-sm font-bold text-[#2B1A15]">
            #{order.order_number}
          </p>
          <p className="mt-0.5 text-[11px] capitalize text-[#806D63]">
            {accent ? (
              <>
                {statusLabel(order.status)} · {order.order_type}
              </>
            ) : (
              <>
                {formatWhen(order.placed_at)} · {statusLabel(order.status)}
              </>
            )}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          <p className="text-sm font-bold text-[#2B1A15]">
            {formatCurrency(order.total)}
          </p>
          <ChevronRight className="h-4 w-4 text-[#C4B5A8]" aria-hidden />
        </div>
      </div>
      {accent ? (
        <p className="mt-2 line-clamp-2 text-xs text-[#806D63]">
          {order.items.length
            ? order.items
                .map((item) => `${item.quantity}× ${item.item_name}`)
                .join(", ")
            : "Order in progress"}
        </p>
      ) : order.loyalty_points_awarded > 0 ? (
        <p className="mt-1 text-[11px] font-semibold text-[#D9A51C]">
          +{order.loyalty_points_awarded} pts earned
        </p>
      ) : null}
    </motion.button>
  );
}

function OrderDetailModal({
  order,
  loading,
  onClose,
}: {
  order: CustomerOrderDetail;
  loading: boolean;
  onClose: () => void;
}) {
  useEffect(() => {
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

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);

    return () => {
      html.style.overflow = prevHtmlOverflow;
      body.style.overflow = prevBodyOverflow;
      body.style.paddingRight = prevBodyPaddingRight;
      window.removeEventListener("keydown", onKey);
    };
  }, [onClose]);

  const address = order.delivery_address;
  const addressLine = address
    ? [address.address_line_1, address.address_line_2, address.city]
        .filter(Boolean)
        .join(", ")
    : null;

  const showBreakdown =
    order.subtotal > 0 ||
    order.delivery_fee > 0 ||
    order.discount_amount > 0 ||
    order.tip_amount > 0 ||
    order.tax_amount > 0;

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
        aria-labelledby="order-detail-title"
        initial={{ opacity: 0, y: 28, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        className="relative z-10 flex max-h-[92vh] w-full max-w-md flex-col overflow-hidden rounded-t-3xl border border-[#E9DED5] bg-[#FFFCF7] shadow-2xl sm:rounded-3xl"
      >
        <header className="flex items-start justify-between gap-3 border-b border-[#E9DED5] px-5 py-4">
          <div>
            <p className="text-[11px] font-semibold tracking-[0.2em] text-[#D9A51C] uppercase">
              Order details
            </p>
            <h2
              id="order-detail-title"
              className="mt-1 font-[family-name:var(--font-display)] text-xl font-bold text-[#2B1A15]"
            >
              #{order.order_number}
            </h2>
            <p className="mt-1 text-xs capitalize text-[#806D63]">
              {statusLabel(order.status)} · {order.order_type}
              {order.placed_at ? ` · ${formatWhen(order.placed_at)}` : ""}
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

        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain px-5 py-5">
          {loading ? (
            <p className="py-6 text-center text-sm text-[#806D63]">
              Loading details…
            </p>
          ) : null}

          <section className="space-y-2">
            <h3 className="text-[10px] font-semibold tracking-[0.16em] text-[#806D63] uppercase">
              Items
            </h3>
            {order.items.length === 0 ? (
              <p className="rounded-2xl border border-dashed border-[#E9DED5] px-4 py-6 text-center text-sm text-[#806D63]">
                Item details unavailable for this order.
              </p>
            ) : (
              <ul className="divide-y divide-[#E9DED5] overflow-hidden rounded-2xl border border-[#E9DED5] bg-white">
                {order.items.map((item, i) => (
                  <li
                    key={`${item.item_name}-${i}`}
                    className="flex items-start justify-between gap-3 px-4 py-3"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#2B1A15]">
                        {item.quantity}× {item.item_name}
                      </p>
                      {item.modifiers && item.modifiers.length > 0 ? (
                        <p className="mt-0.5 text-[11px] text-[#806D63]">
                          {item.modifiers
                            .map((m) =>
                              m.price_adjustment
                                ? `${m.name} (+${formatCurrency(m.price_adjustment)})`
                                : m.name
                            )
                            .join(", ")}
                        </p>
                      ) : null}
                      {item.notes ? (
                        <p className="mt-0.5 text-[11px] italic text-[#806D63]">
                          {item.notes}
                        </p>
                      ) : null}
                    </div>
                    <p className="shrink-0 text-sm font-semibold text-[#2B1A15]">
                      {formatCurrency(item.total_price)}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {showBreakdown ? (
            <section className="space-y-2 rounded-2xl border border-[#E9DED5] bg-white px-4 py-3 text-sm">
              {order.subtotal > 0 ? (
                <div className="flex justify-between gap-3 text-[#806D63]">
                  <span>Subtotal</span>
                  <span>{formatCurrency(order.subtotal)}</span>
                </div>
              ) : null}
              {order.delivery_fee > 0 ? (
                <div className="flex justify-between gap-3 text-[#806D63]">
                  <span>Delivery</span>
                  <span>{formatCurrency(order.delivery_fee)}</span>
                </div>
              ) : null}
              {order.tax_amount > 0 ? (
                <div className="flex justify-between gap-3 text-[#806D63]">
                  <span>Tax</span>
                  <span>{formatCurrency(order.tax_amount)}</span>
                </div>
              ) : null}
              {order.discount_amount > 0 ? (
                <div className="flex justify-between gap-3 text-[#806D63]">
                  <span>Discount</span>
                  <span>-{formatCurrency(order.discount_amount)}</span>
                </div>
              ) : null}
              {order.tip_amount > 0 ? (
                <div className="flex justify-between gap-3 text-[#806D63]">
                  <span>Tip</span>
                  <span>{formatCurrency(order.tip_amount)}</span>
                </div>
              ) : null}
              <div className="flex justify-between gap-3 border-t border-[#E9DED5] pt-2 font-bold text-[#2B1A15]">
                <span>Total</span>
                <span>{formatCurrency(order.total)}</span>
              </div>
            </section>
          ) : (
            <div className="flex justify-between gap-3 rounded-2xl border border-[#E9DED5] bg-white px-4 py-3 text-sm font-bold text-[#2B1A15]">
              <span>Total</span>
              <span>{formatCurrency(order.total)}</span>
            </div>
          )}

          <dl className="space-y-2">
            <div className="rounded-2xl border border-[#E9DED5] bg-white px-4 py-3">
              <dt className="text-[10px] font-semibold tracking-wide text-[#806D63] uppercase">
                Payment
              </dt>
              <dd className="mt-0.5 text-sm font-semibold capitalize text-[#2B1A15]">
                {paymentLabel(order.payment_method)}
                {order.payment_status
                  ? ` · ${statusLabel(order.payment_status)}`
                  : ""}
              </dd>
            </div>
            {addressLine ? (
              <div className="rounded-2xl border border-[#E9DED5] bg-white px-4 py-3">
                <dt className="text-[10px] font-semibold tracking-wide text-[#806D63] uppercase">
                  {address?.label || "Delivery address"}
                </dt>
                <dd className="mt-0.5 text-sm font-semibold text-[#2B1A15]">
                  {addressLine}
                </dd>
              </div>
            ) : null}
            {order.special_instructions ? (
              <div className="rounded-2xl border border-[#E9DED5] bg-white px-4 py-3">
                <dt className="text-[10px] font-semibold tracking-wide text-[#806D63] uppercase">
                  Notes
                </dt>
                <dd className="mt-0.5 text-sm text-[#2B1A15]">
                  {order.special_instructions}
                </dd>
              </div>
            ) : null}
            {order.loyalty_points_awarded > 0 ? (
              <div className="rounded-2xl border border-[#D9A51C]/35 bg-[#D9A51C]/10 px-4 py-3">
                <dt className="text-[10px] font-semibold tracking-wide text-[#806D63] uppercase">
                  Rewards
                </dt>
                <dd className="mt-0.5 text-sm font-semibold text-[#D9A51C]">
                  +{order.loyalty_points_awarded} pts earned
                </dd>
              </div>
            ) : null}
          </dl>
        </div>
      </motion.div>
    </div>
  );
}

export function CustomerOrdersClient() {
  const { customer, openAuth } = useShopShell();
  const [activeOrders, setActiveOrders] = useState<CustomerOrderSummary[]>([]);
  const [pastOrders, setPastOrders] = useState<CustomerOrderSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<CustomerOrderDetail | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);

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

  const openOrder = (order: CustomerOrderSummary) => {
    setSelected(summaryToDetail(order));
    setDetailLoading(true);
    void fetchCustomerOrderDetail(order.id)
      .then((detail) => {
        setSelected(detail);
      })
      .catch(() => {
        /* keep summary fallback */
      })
      .finally(() => {
        setDetailLoading(false);
      });
  };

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
                <OrderCard
                  key={order.id}
                  order={order}
                  accent
                  delay={Math.min(i, 6) * 0.04}
                  onOpen={openOrder}
                />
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
                <OrderCard
                  key={order.id}
                  order={order}
                  delay={Math.min(i, 8) * 0.03}
                  onOpen={openOrder}
                />
              ))
            )}
          </section>
        </>
      )}

      {selected ? (
        <OrderDetailModal
          order={selected}
          loading={detailLoading}
          onClose={() => setSelected(null)}
        />
      ) : null}
    </motion.main>
  );
}
