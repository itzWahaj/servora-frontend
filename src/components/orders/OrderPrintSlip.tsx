"use client";

import React from "react";
import { mediaUrl } from "@/lib/mediaUrl";
import { formatCurrency, formatDateTime, getStatusLabel } from "@/lib/utils";
import { paymentMethodLabel } from "@/lib/payment-types";
import type { Order, RestaurantSettings } from "@/types";

function stripUrl(url: string) {
  return url.replace(/^https?:\/\//i, "").replace(/\/$/, "");
}

export function OrderPrintSlip({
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

  const tableLabel = (order.table_label || "").trim();
  const guestFromNotes = (() => {
    const notes = order.special_instructions || "";
    const m = /^Guest:\s*([^.\n]+)/i.exec(notes);
    return m?.[1]?.trim() || "";
  })();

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
            fontSize: 16,
            fontWeight: 900,
            letterSpacing: 0.4,
            textTransform: "uppercase",
          }}
        >
          {restaurantName}
        </div>
        {restaurant.address ? (
          <div style={{ fontSize: 11, marginTop: 3, color: "#333" }}>
            {restaurant.address}
          </div>
        ) : null}
        {contactLine ? (
          <div style={{ fontSize: 11, marginTop: 2, color: "#333" }}>
            {contactLine}
          </div>
        ) : null}
        <div
          style={{
            marginTop: 8,
            display: "inline-block",
            border: "2px solid #111",
            padding: "4px 12px",
            fontSize: 11,
            fontWeight: 800,
            letterSpacing: 1,
          }}
        >
          {order.order_type === "dine_in" ? "DINE-IN SLIP" : "ORDER SLIP"}
        </div>
      </div>

      <hr className="print-slip__rule print-slip__rule--solid" />

      <div style={{ textAlign: "center" }}>
        <div style={{ fontSize: 24, fontWeight: 900, letterSpacing: 0.5 }}>
          {order.order_number}
        </div>
        <div style={{ fontSize: 12, fontWeight: 700, marginTop: 3 }}>
          {(order.order_type || "delivery").toUpperCase()} ·{" "}
          {getStatusLabel(order.status).toUpperCase()}
        </div>
        {order.order_type === "dine_in" ? (
          <div style={{ fontSize: 12, fontWeight: 800, marginTop: 3 }}>
            {tableLabel ? `Table ${tableLabel}` : "No table"}
            {guestFromNotes ? ` · ${guestFromNotes}` : ""}
          </div>
        ) : null}
        {order.placed_by_name ? (
          <div style={{ fontSize: 11, marginTop: 3 }}>
            Waiter: {order.placed_by_name}
          </div>
        ) : null}
        <div style={{ fontSize: 11, marginTop: 3 }}>
          Placed {formatDateTime(order.placed_at)}
        </div>
      </div>

      <hr className="print-slip__rule" />

      <div>
        <div style={{ fontSize: 10, fontWeight: 800, letterSpacing: 0.8 }}>
          CUSTOMER
        </div>
        <div style={{ fontSize: 13, fontWeight: 800, marginTop: 3 }}>
          {guestFromNotes || order.customer?.name || "Guest"}
        </div>
        {order.customer?.phone && order.customer.phone !== "—" ? (
          <div style={{ fontSize: 12 }}>{order.customer.phone}</div>
        ) : null}
        {order.order_type === "delivery" && addressLine ? (
          <div style={{ marginTop: 6 }}>
            <div style={{ fontSize: 10, fontWeight: 800, letterSpacing: 0.8 }}>
              DELIVER TO{hasGps ? " · GPS PIN" : ""}
            </div>
            <div style={{ fontSize: 12, marginTop: 2 }}>{addressLine}</div>
          </div>
        ) : null}
        {order.special_instructions ? (
          <div
            style={{
              marginTop: 8,
              border: "1px solid #111",
              padding: 6,
              fontSize: 12,
            }}
          >
            <strong>NOTE:</strong> {order.special_instructions}
          </div>
        ) : null}
      </div>

      <hr className="print-slip__rule" />

      <div style={{ fontSize: 10, fontWeight: 800, letterSpacing: 0.8 }}>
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
                fontSize: 13,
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
                style={{ fontSize: 11, paddingLeft: 12, color: "#222" }}
              >
                + {mod.modifier_name}
                {mod.price_adjustment > 0
                  ? ` (${formatCurrency(mod.price_adjustment)})`
                  : ""}
              </div>
            ))}
            {item.notes ? (
              <div
                style={{ fontSize: 11, paddingLeft: 12, fontStyle: "italic" }}
              >
                “{item.notes}”
              </div>
            ) : null}
          </div>
        ))}
      </div>

      <hr className="print-slip__rule" />

      <div style={{ fontSize: 12 }}>
        <div style={{ display: "flex", justifyContent: "space-between" }}>
          <span>Subtotal</span>
          <span>{formatCurrency(order.subtotal)}</span>
        </div>
        {(order.delivery_fee || 0) > 0 ? (
          <div style={{ display: "flex", justifyContent: "space-between" }}>
            <span>Delivery</span>
            <span>{formatCurrency(order.delivery_fee)}</span>
          </div>
        ) : null}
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
          fontSize: 16,
          fontWeight: 900,
        }}
      >
        <span>TOTAL</span>
        <span>{formatCurrency(order.total)}</span>
      </div>
      <div style={{ fontSize: 11, marginTop: 4 }}>
        Pay: {paymentMethodLabel(order.payment_method)} ·{" "}
        {(order.payment_status || "pending").toUpperCase()}
      </div>

      <hr className="print-slip__rule" />

      <div style={{ textAlign: "center", fontSize: 10, marginTop: 4 }}>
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

export function printOrderSlip() {
  requestAnimationFrame(() => {
    window.print();
  });
}
