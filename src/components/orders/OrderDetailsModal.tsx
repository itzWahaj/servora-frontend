"use client";

import React from "react";
import { createPortal } from "react-dom";
import {
  X,
  Clock,
  MapPin,
  Phone,
  Mail,
  Printer,
  CheckCircle2,
  Truck,
  ChefHat,
  Ban,
  PackageCheck,
  Star,
  Heart,
  ExternalLink,
  Banknote,
} from "lucide-react";
import { useRestaurant } from "@/lib/store";
import { mediaUrl } from "@/lib/mediaUrl";
import {
  formatCurrency,
  formatDateTime,
  getStatusColor,
  getStatusLabel,
} from "@/lib/utils";
import {
  isPrepaidPaymentMethod,
  isTransferPaymentMethod,
  paymentMethodLabel,
} from "@/lib/payment-types";
import { AnimatedModal } from "@/components/ui/AnimatedModal";
import { Order, OrderAddress, OrderStatus, RestaurantSettings } from "@/types";

function mapsUrlForAddress(address: OrderAddress): string | null {
  const lat = address.latitude;
  const lng = address.longitude;
  if (
    typeof lat === "number" &&
    typeof lng === "number" &&
    Number.isFinite(lat) &&
    Number.isFinite(lng)
  ) {
    return `https://www.google.com/maps?q=${lat},${lng}`;
  }
  const query = [
    address.address_line_1,
    address.address_line_2,
    address.city,
  ]
    .map((p) => (p || "").trim())
    .filter(Boolean)
    .join(", ");
  if (!query) return null;
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}

function stripUrl(url: string) {
  return url.replace(/^https?:\/\//i, "").replace(/\/$/, "");
}

function PrintOrderSlip({
  order,
  restaurant,
}: {
  order: Order;
  restaurant: RestaurantSettings;
}) {
  const addressLine = order.delivery_address
    ? [
        order.delivery_address.address_line_1,
        order.delivery_address.address_line_2,
        order.delivery_address.city,
      ]
        .map((p) => (p || "").trim())
        .filter(Boolean)
        .join(", ")
    : "";
  const hasGps =
    typeof order.delivery_address?.latitude === "number" &&
    typeof order.delivery_address?.longitude === "number";

  const restaurantName = (restaurant.name || "Restaurant").trim();
  const contactLine = [restaurant.phone, restaurant.email]
    .map((p) => (p || "").trim())
    .filter(Boolean)
    .join(" · ");
  const socialLines = [
    restaurant.facebook_url ? stripUrl(restaurant.facebook_url) : "",
    restaurant.instagram_url ? stripUrl(restaurant.instagram_url) : "",
    restaurant.website ? stripUrl(restaurant.website) : "",
  ].filter(Boolean);

  return (
    <div id="print-ticket-area" className="print-slip" aria-hidden="true">
      <div style={{ textAlign: "center", paddingBottom: 4 }}>
        {restaurant.logo_url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={mediaUrl(restaurant.logo_url)}
            alt=""
            className="print-slip__logo"
          />
        ) : null}
        <div
          style={{
            fontSize: 15,
            fontWeight: 900,
            letterSpacing: 0.4,
            textTransform: "uppercase",
          }}
        >
          {restaurantName}
        </div>
        {restaurant.address ? (
          <div style={{ fontSize: 9, marginTop: 2, color: "#333" }}>
            {restaurant.address}
          </div>
        ) : null}
        {contactLine ? (
          <div style={{ fontSize: 9, marginTop: 1, color: "#333" }}>
            {contactLine}
          </div>
        ) : null}
        <div
          style={{
            marginTop: 8,
            display: "inline-block",
            border: "2px solid #111",
            padding: "3px 10px",
            fontSize: 10,
            fontWeight: 800,
            letterSpacing: 1,
          }}
        >
          ORDER SLIP
        </div>
      </div>

      <hr className="print-slip__rule print-slip__rule--solid" />

      <div style={{ textAlign: "center" }}>
        <div style={{ fontSize: 22, fontWeight: 900, letterSpacing: 0.5 }}>
          {order.order_number}
        </div>
        <div style={{ fontSize: 11, fontWeight: 700, marginTop: 2 }}>
          {(order.order_type || "delivery").toUpperCase()} ·{" "}
          {getStatusLabel(order.status).toUpperCase()}
        </div>
        <div style={{ fontSize: 10, marginTop: 2 }}>
          Placed {formatDateTime(order.placed_at)}
        </div>
      </div>

      <hr className="print-slip__rule" />

      <div>
        <div style={{ fontSize: 9, fontWeight: 800, letterSpacing: 0.8 }}>
          CUSTOMER
        </div>
        <div style={{ fontSize: 12, fontWeight: 800, marginTop: 2 }}>
          {order.customer?.name || "Guest"}
        </div>
        <div style={{ fontSize: 11 }}>{order.customer?.phone || "—"}</div>
        {order.order_type === "delivery" && addressLine ? (
          <div style={{ marginTop: 6 }}>
            <div style={{ fontSize: 9, fontWeight: 800, letterSpacing: 0.8 }}>
              DELIVER TO{hasGps ? " · GPS PIN" : ""}
            </div>
            <div style={{ fontSize: 11, marginTop: 2 }}>{addressLine}</div>
          </div>
        ) : null}
        {order.special_instructions ? (
          <div
            style={{
              marginTop: 8,
              border: "1px solid #111",
              padding: 6,
              fontSize: 11,
            }}
          >
            <strong>NOTE:</strong> {order.special_instructions}
          </div>
        ) : null}
      </div>

      <hr className="print-slip__rule" />

      <div style={{ fontSize: 9, fontWeight: 800, letterSpacing: 0.8 }}>
        ITEMS
      </div>
      <div style={{ marginTop: 4 }}>
        {(order.items || []).map((item) => (
          <div key={item.id} style={{ marginBottom: 8 }}>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                gap: 8,
                fontSize: 12,
                fontWeight: 800,
              }}
            >
              <span>
                {item.quantity}× {item.item_name}
              </span>
              <span>{formatCurrency(item.total_price)}</span>
            </div>
            {(item.modifiers || []).map((mod) => (
              <div
                key={mod.id}
                style={{ fontSize: 10, paddingLeft: 12, color: "#222" }}
              >
                + {mod.modifier_name}
                {mod.price_adjustment > 0
                  ? ` (${formatCurrency(mod.price_adjustment)})`
                  : ""}
              </div>
            ))}
            {item.notes ? (
              <div style={{ fontSize: 10, paddingLeft: 12, fontStyle: "italic" }}>
                “{item.notes}”
              </div>
            ) : null}
          </div>
        ))}
      </div>

      <hr className="print-slip__rule" />

      <div style={{ fontSize: 11 }}>
        <div style={{ display: "flex", justifyContent: "space-between" }}>
          <span>Subtotal</span>
          <span>{formatCurrency(order.subtotal)}</span>
        </div>
        <div style={{ display: "flex", justifyContent: "space-between" }}>
          <span>Delivery</span>
          <span>{formatCurrency(order.delivery_fee)}</span>
        </div>
        <div style={{ display: "flex", justifyContent: "space-between" }}>
          <span>Tax</span>
          <span>{formatCurrency(order.tax_amount)}</span>
        </div>
        {(order.tip_amount || 0) > 0 ? (
          <div style={{ display: "flex", justifyContent: "space-between" }}>
            <span>Tip</span>
            <span>{formatCurrency(order.tip_amount)}</span>
          </div>
        ) : null}
        {(order.discount_amount || 0) > 0 ? (
          <div style={{ display: "flex", justifyContent: "space-between" }}>
            <span>Discount</span>
            <span>-{formatCurrency(order.discount_amount)}</span>
          </div>
        ) : null}
      </div>

      <hr className="print-slip__rule print-slip__rule--solid" />

      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "baseline",
          fontSize: 14,
          fontWeight: 900,
        }}
      >
        <span>TOTAL</span>
        <span>{formatCurrency(order.total)}</span>
      </div>
      <div style={{ fontSize: 10, marginTop: 4 }}>
        Pay: {paymentMethodLabel(order.payment_method)} ·{" "}
        {(order.payment_status || "pending").toUpperCase()}
      </div>

      <hr className="print-slip__rule" />

      <div style={{ textAlign: "center", fontSize: 9, marginTop: 4 }}>
        Thank you — {restaurantName}
        {socialLines.map((line) => (
          <React.Fragment key={line}>
            <br />
            {line}
          </React.Fragment>
        ))}
      </div>
    </div>
  );
}

export function OrderDetailsModal() {
  const {
    orders,
    selectedOrderId,
    setSelectedOrderId,
    updateOrderStatus,
    confirmPaymentReceived,
    restaurant,
  } = useRestaurant();
  const [confirmingPayment, setConfirmingPayment] = React.useState(false);
  const [paymentError, setPaymentError] = React.useState<string | null>(null);
  const [cachedOrder, setCachedOrder] = React.useState<Order | null>(null);
  const mounted = React.useSyncExternalStore(
    () => () => {},
    () => true,
    () => false
  );

  const liveOrder = selectedOrderId
    ? orders.find((o) => o.id === selectedOrderId) || null
    : null;

  if (liveOrder && liveOrder !== cachedOrder) {
    setCachedOrder(liveOrder);
  }

  const order = liveOrder || cachedOrder;
  const open = Boolean(selectedOrderId && order);

  if (!order) {
    return null;
  }

  const isPrepaid = isPrepaidPaymentMethod(order.payment_method);
  const awaitingTransferConfirm =
    isTransferPaymentMethod(order.payment_method) &&
    order.payment_status === "pending" &&
    Boolean(order.payment_id);

  const handleConfirmPayment = async () => {
    setConfirmingPayment(true);
    setPaymentError(null);
    try {
      await confirmPaymentReceived(order.id);
    } catch (err) {
      setPaymentError(
        err instanceof Error ? err.message : "Could not confirm payment"
      );
    } finally {
      setConfirmingPayment(false);
    }
  };

  const statusStyle = getStatusColor(order.status);
  const mapsUrl = order.delivery_address
    ? mapsUrlForAddress(order.delivery_address)
    : null;

  const handlePrint = () => {
    // Allow the portal slip to paint before the browser print dialog
    requestAnimationFrame(() => {
      window.print();
    });
  };

  const nextStatuses: Record<
    OrderStatus,
    { label: string; next: OrderStatus; icon: typeof CheckCircle2 }[]
  > = {
    pending: [
      { label: "Accept & Confirm", next: "confirmed", icon: CheckCircle2 },
      { label: "Cancel Order", next: "cancelled", icon: Ban },
    ],
    confirmed: [
      { label: "Send to Kitchen", next: "preparing", icon: ChefHat },
      { label: "Cancel Order", next: "cancelled", icon: Ban },
    ],
    preparing: [
      { label: "Mark as Ready", next: "ready", icon: PackageCheck },
      { label: "Cancel Order", next: "cancelled", icon: Ban },
    ],
    ready: [
      {
        label:
          order.order_type === "delivery"
            ? "Dispatch for Delivery"
            : "Customer Picked Up",
        next: order.order_type === "delivery" ? "out_for_delivery" : "delivered",
        icon: Truck,
      },
      { label: "Cancel Order", next: "cancelled", icon: Ban },
    ],
    out_for_delivery: [
      { label: "Mark as Delivered", next: "delivered", icon: CheckCircle2 },
      { label: "Cancel Order", next: "cancelled", icon: Ban },
    ],
    delivered: [],
    cancelled: [],
  };

  return (
    <>
    <AnimatedModal
      open={open}
      onClose={() => setSelectedOrderId(null)}
      className="print:hidden"
      zIndexClassName="z-50"
      panelClassName="flex max-h-[90vh] max-w-2xl flex-col border border-[#E9DED5] bg-white"
      labelledBy="order-details-title"
    >
        <div className="flex items-center justify-between border-b border-[#E9DED5] p-6">
          <div className="flex items-center gap-3">
            <span
              id="order-details-title"
              className="text-xl font-black tracking-tight text-[#3A2018]"
            >
              {order.order_number}
            </span>
            <span
              className={`text-xs px-2.5 py-1 rounded-full font-bold uppercase tracking-wider ${statusStyle.bg} ${statusStyle.text} border ${statusStyle.border}`}
            >
              {getStatusLabel(order.status)}
            </span>
            <span className="text-xs px-2 py-0.5 rounded-md bg-[#F5EDE4] text-[#806D63] font-medium capitalize">
              {order.order_type === "dine_in" ? "Dine-in" : order.order_type}
            </span>
            {order.order_type === "dine_in" ? (
              <span className="text-xs px-2 py-0.5 rounded-md bg-[#3A2018] text-white font-bold">
                {order.table_label?.trim() ? order.table_label : "No table"}
              </span>
            ) : null}
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handlePrint}
              className="p-2 rounded-xl bg-[#F5EDE4] hover:bg-[#E9DED5] text-[#806D63] hover:text-[#3A2018] transition-colors flex items-center gap-1.5 text-xs font-semibold"
              title="Print Kitchen Ticket"
            >
              <Printer className="w-4 h-4 text-[#D9A51C]" />
              <span className="hidden sm:inline">Print Slip</span>
            </button>
            <button
              onClick={() => setSelectedOrderId(null)}
              className="p-2 rounded-xl bg-[#F5EDE4] hover:bg-[#E9DED5] text-[#806D63] hover:text-[#3A2018] transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Content body */}
        <div className="p-6 space-y-6 overflow-y-auto flex-1">
          {/* Customer details card */}
          <div className="p-4 rounded-2xl bg-[#FFFCF7] border border-[#E9DED5] space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[#806D63] uppercase tracking-wider">
                {order.order_type === "dine_in"
                  ? "Guest & Table"
                  : "Customer & Delivery"}
              </span>
              <span className="text-xs text-[#806D63] flex items-center gap-1">
                <Clock className="w-3.5 h-3.5" />
                Placed {formatDateTime(order.placed_at)}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
              <div className="space-y-1">
                <p className="font-bold text-[#2B1A15]">
                  {order.customer?.name || "Guest"}
                </p>
                <p className="text-xs text-[#806D63] flex items-center gap-1.5">
                  <Phone className="w-3.5 h-3.5 text-[#D9A51C]" />
                  {order.customer?.phone ? (
                    <a
                      href={`tel:${order.customer.phone}`}
                      className="hover:underline"
                    >
                      {order.customer.phone}
                    </a>
                  ) : (
                    "—"
                  )}
                </p>
                <p className="text-xs text-[#806D63] flex items-center gap-1.5">
                  <Mail className="w-3.5 h-3.5 text-[#806D63]" />
                  {order.customer?.email || "—"}
                </p>
                {order.order_type === "dine_in" ? (
                  <p className="text-xs font-semibold text-[#3A2018]">
                    Table:{" "}
                    {order.table_label?.trim() ? order.table_label : "No table"}
                  </p>
                ) : null}
                {order.placed_by_name ? (
                  <p className="text-xs text-[#806D63]">
                    Waiter · {order.placed_by_name}
                  </p>
                ) : null}
              </div>

              {order.delivery_address && (
                <div className="space-y-1">
                  <span className="text-xs font-semibold text-[#2B1A15] flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-[#D9A51C]" />
                    {order.delivery_address.label}
                    {typeof order.delivery_address.latitude === "number" &&
                      typeof order.delivery_address.longitude === "number" && (
                        <span className="ml-1 text-[10px] font-bold uppercase tracking-wide text-[#4D8A35] bg-[rgba(77,138,53,0.12)] px-1.5 py-0.5 rounded">
                          GPS pin
                        </span>
                      )}
                  </span>
                  <p className="text-xs text-[#806D63] leading-relaxed">
                    {order.delivery_address.address_line_1}
                    {order.delivery_address.address_line_2 &&
                      `, ${order.delivery_address.address_line_2}`}
                    , {order.delivery_address.city}
                  </p>
                  {mapsUrl && (
                    <a
                      href={mapsUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 mt-1 text-xs font-bold text-[#3A2018] hover:text-[#D9A51C] transition-colors"
                    >
                      <ExternalLink className="w-3.5 h-3.5 text-[#D9A51C]" />
                      Open in Maps
                    </a>
                  )}
                </div>
              )}
            </div>

            {order.special_instructions && (
              <div className="mt-3 p-3 rounded-xl bg-[#D9A51C]/10 border border-[#D9A51C]/30 text-xs text-[#3A2018]">
                <span className="font-bold block mb-0.5">Special Instructions:</span>
                {order.special_instructions}
              </div>
            )}
          </div>

          {isPrepaid ? (
            <div className="p-4 rounded-2xl border border-[#D9A51C]/40 bg-[#D9A51C]/10 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-xs font-bold text-[#3A2018] uppercase tracking-wider">
                  Prepaid payment
                </h3>
                <span
                  className={`px-2 py-0.5 rounded-full text-[11px] font-semibold uppercase ${
                    order.payment_status === "completed"
                      ? "bg-[#4D8A35]/15 text-[#4D8A35]"
                      : "bg-white text-[#3A2018] border border-[#D9A51C]/40"
                  }`}
                >
                  {order.payment_status === "completed"
                    ? "Paid"
                    : "Awaiting confirmation"}
                </span>
              </div>
              <div className="grid gap-2 text-xs sm:grid-cols-2">
                <div>
                  <p className="text-[#806D63] font-semibold">Method</p>
                  <p className="font-bold text-[#2B1A15]">
                    {paymentMethodLabel(order.payment_method)}
                  </p>
                </div>
                <div>
                  <p className="text-[#806D63] font-semibold">TXID / Ref</p>
                  <p className="font-mono font-bold text-[#2B1A15] break-all">
                    {order.payment_transaction_id || "Not provided"}
                  </p>
                </div>
              </div>
              {order.payment_proof_url ? (
                <div>
                  <p className="text-[11px] font-semibold text-[#806D63] mb-1.5">
                    Payment screenshot
                  </p>
                  <a
                    href={order.payment_proof_url}
                    target="_blank"
                    rel="noreferrer"
                    className="block overflow-hidden rounded-xl border border-[#E9DED5] bg-white"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={order.payment_proof_url}
                      alt="Payment proof screenshot"
                      className="max-h-72 w-full object-contain"
                    />
                  </a>
                  <a
                    href={order.payment_proof_url}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-1.5 inline-flex text-[11px] font-bold text-[#3A2018] underline"
                  >
                    Open full size
                  </a>
                </div>
              ) : (
                <p className="text-[11px] text-[#806D63]">
                  No payment screenshot uploaded by the customer.
                </p>
              )}
              {awaitingTransferConfirm ? (
                <div className="pt-1 space-y-2">
                  <button
                    type="button"
                    onClick={() => void handleConfirmPayment()}
                    disabled={confirmingPayment}
                    className="inline-flex items-center gap-2 rounded-xl bg-[#4D8A35] px-3 py-2 text-xs font-bold text-white disabled:opacity-60"
                  >
                    <Banknote className="h-3.5 w-3.5" />
                    {confirmingPayment
                      ? "Confirming…"
                      : "Mark payment received"}
                  </button>
                  {paymentError ? (
                    <p className="text-[11px] text-[#D9362B]">{paymentError}</p>
                  ) : null}
                </div>
              ) : null}
            </div>
          ) : null}

          {/* Items breakdown */}
          <div>
            <h3 className="text-xs font-bold text-[#806D63] uppercase tracking-wider mb-3">
              Order Items ({order.items?.length || 0})
            </h3>
            <div className="divide-y divide-[#E9DED5] rounded-2xl border border-[#E9DED5] bg-white overflow-hidden">
              {(order.items || []).map((item) => (
                <div
                  key={item.id}
                  className="p-4 flex items-start justify-between gap-4"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="px-2 py-0.5 rounded-md bg-[#D9A51C]/15 text-[#3A2018] font-bold text-xs">
                        {item.quantity}x
                      </span>
                      <span className="font-bold text-[#2B1A15] text-sm">
                        {item.item_name}
                      </span>
                    </div>

                    {item.modifiers && item.modifiers.length > 0 && (
                      <div className="pl-8 space-y-0.5">
                        {item.modifiers.map((mod) => (
                          <div
                            key={mod.id}
                            className="text-xs text-[#806D63] flex items-center gap-1"
                          >
                            <span>+ {mod.modifier_name}</span>
                            {mod.price_adjustment > 0 && (
                              <span className="text-[#806D63]">
                                ({formatCurrency(mod.price_adjustment)})
                              </span>
                            )}
                          </div>
                        ))}
                      </div>
                    )}

                    {item.notes && (
                      <p className="text-xs text-[#D9A51C] italic pl-8">
                        &quot;{item.notes}&quot;
                      </p>
                    )}
                  </div>

                  <span className="font-mono text-sm font-semibold text-[#2B1A15]">
                    {formatCurrency(item.total_price)}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Price Calculation */}
          <div className="p-4 rounded-2xl bg-[#FFFCF7] border border-[#E9DED5] space-y-2 text-sm">
            <div className="flex justify-between text-[#806D63] text-xs">
              <span>Subtotal</span>
              <span className="font-mono">{formatCurrency(order.subtotal)}</span>
            </div>
            <div className="flex justify-between text-[#806D63] text-xs">
              <span>Delivery Fee</span>
              <span className="font-mono">{formatCurrency(order.delivery_fee)}</span>
            </div>
            <div className="flex justify-between text-[#806D63] text-xs">
              <span>Sales Tax</span>
              <span className="font-mono">{formatCurrency(order.tax_amount)}</span>
            </div>
            {(order.tip_amount || 0) > 0 && (
              <div className="flex justify-between text-[#806D63] text-xs">
                <span>Rider tip</span>
                <span className="font-mono">{formatCurrency(order.tip_amount)}</span>
              </div>
            )}
            {order.discount_amount > 0 && (
              <div className="flex justify-between text-[#D9362B] text-xs">
                <span>Promotional Discount</span>
                <span className="font-mono">
                  -{formatCurrency(order.discount_amount)}
                </span>
              </div>
            )}
            <div className="border-t border-[#E9DED5] pt-2 flex justify-between items-center text-[#2B1A15] font-bold text-base">
              <span>Total Bill</span>
              <span className="font-mono text-[#3A2018]">
                {formatCurrency(order.total)}
              </span>
            </div>
            {!isPrepaid ? (
              <div className="pt-1 flex items-center justify-between text-xs text-[#806D63]">
                <span>
                  Payment:{" "}
                  <strong className="text-[#2B1A15]">
                    {paymentMethodLabel(order.payment_method)}
                  </strong>
                </span>
                <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold uppercase bg-[#D9A51C]/15 text-[#3A2018]">
                  {order.payment_status || "pending"}
                </span>
              </div>
            ) : null}
            {(order.loyalty_points_awarded || 0) > 0 && (
              <p className="text-[11px] text-[#4D8A35] font-semibold pt-1">
                +{order.loyalty_points_awarded} loyalty pts awarded
              </p>
            )}
          </div>

          {order.rating?.score ? (
            <div className="p-4 rounded-2xl bg-[#FFFCF7] border border-[#E9DED5] flex items-center gap-3">
              <div className="flex items-center gap-0.5">
                {Array.from({ length: 5 }).map((_, i) => (
                  <Star
                    key={i}
                    className={`w-4 h-4 ${
                      i < order.rating!.score
                        ? "text-[#D9A51C] fill-[#D9A51C]"
                        : "text-[#E9DED5]"
                    }`}
                  />
                ))}
              </div>
              <div>
                <p className="text-xs font-bold text-[#2B1A15]">
                  Customer rating · {order.rating.score}/5
                </p>
                {order.rating.comment ? (
                  <p className="text-xs text-[#806D63] mt-0.5">
                    {order.rating.comment}
                  </p>
                ) : null}
              </div>
            </div>
          ) : order.status === "delivered" ? (
            <div className="p-3 rounded-2xl border border-dashed border-[#E9DED5] text-xs text-[#806D63] flex items-center gap-2">
              <Heart className="w-3.5 h-3.5 text-[#D9A51C]" />
              Waiting for customer rating
            </div>
          ) : null}
        </div>

        {/* Footer actions */}
        <div className="p-5 border-t border-[#E9DED5] bg-[#F5EDE4] flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs text-[#806D63]">
            Advance status or handle cancellation
          </div>
          <div className="flex items-center gap-2">
            {nextStatuses[order.status]?.map((action) => {
              const ActionIcon = action.icon;
              const isReject = action.next === "cancelled";
              return (
                <button
                  key={action.next}
                  onClick={() => {
                    if (
                      action.next === "cancelled" &&
                      !window.confirm(
                        `Cancel order ${order.order_number}? This cannot be undone.`
                      )
                    ) {
                      return;
                    }
                    updateOrderStatus(order.id, action.next);
                    if (action.next === "delivered" || action.next === "cancelled") {
                      setSelectedOrderId(null);
                    }
                  }}
                  className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-all active:scale-95 ${
                    isReject
                      ? "bg-[#D9362B]/10 hover:bg-[#D9362B]/20 text-[#D9362B] border border-[#D9362B]/20"
                      : "bg-[#3A2018] hover:bg-[#4A2A20] text-white"
                  }`}
                >
                  <ActionIcon className="w-4 h-4" />
                  <span>{action.label}</span>
                </button>
              );
            })}
          </div>
        </div>
    </AnimatedModal>

      {mounted
        ? createPortal(
            <PrintOrderSlip order={order} restaurant={restaurant} />,
            document.body
          )
        : null}
    </>
  );
}
