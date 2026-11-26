"use client";

import React from "react";
import {
  Clock,
  ChevronRight,
  Eye,
  Ban,
} from "lucide-react";
import { useRestaurant } from "@/lib/store";
import {
  isPrepaidPaymentMethod,
  isTransferPaymentMethod,
  paymentMethodLabel,
} from "@/lib/payment-types";
import { formatCurrency, formatElapsedAgo } from "@/lib/utils";
import { Order, OrderStatus } from "@/types";

const CANCELLABLE: OrderStatus[] = [
  "pending",
  "confirmed",
  "preparing",
  "ready",
  "out_for_delivery",
];

interface KanbanColumnProps {
  title: string;
  count: number;
  orders: Order[];
  statusKey: OrderStatus;
  accentColor: string;
  headerBg: string;
  onSelectOrder: (id: number) => void;
  onAdvanceStatus: (id: number, nextStatus: OrderStatus) => void;
  nextStatusLabel?: string;
  nextStatusKey?: OrderStatus;
}

function KanbanColumn({
  title,
  count,
  orders,
  accentColor,
  headerBg,
  onSelectOrder,
  onAdvanceStatus,
  nextStatusLabel,
  nextStatusKey,
  currentTime,
}: KanbanColumnProps & { currentTime: number }) {
  return (
    <div className="dashboard-card flex h-[calc(100vh-14rem)] max-w-[340px] min-w-[280px] flex-1 flex-col p-3 transition-shadow duration-300 hover:shadow-md">
      {/* Column Header */}
      <div
        className={`px-4 py-3 rounded-2xl ${headerBg} border border-[#E9DED5] flex items-center justify-between mb-3`}
      >
        <div className="flex items-center gap-2">
          <span className={`w-2.5 h-2.5 rounded-full ${accentColor}`}></span>
          <span className="font-bold text-[#2B1A15] text-sm">{title}</span>
        </div>
        <span className="text-xs px-2.5 py-0.5 rounded-full bg-white border border-[#E9DED5] font-mono font-bold text-[#806D63]">
          {count}
        </span>
      </div>

      {/* Cards Scrollable list */}
      <div className="flex-1 overflow-y-auto space-y-3 pr-1">
        {orders.length === 0 ? (
          <div className="h-40 flex flex-col items-center justify-center text-center p-4 rounded-2xl border border-dashed border-[#E9DED5] text-[#806D63] text-xs">
            No orders in this stage
          </div>
        ) : (
          orders.map((order) => {
            const elapsedMins = currentTime
              ? Math.max(
                  0,
                  Math.floor(
                    (currentTime - new Date(order.placed_at).getTime()) / 60000
                  )
                )
              : 0;
            const isUrgent = elapsedMins > 20 && order.status !== "delivered";
            const canCancel = CANCELLABLE.includes(order.status);

            return (
              <div
                key={order.id}
                className="group relative p-4 rounded-2xl bg-[#FFFCF7] hover:bg-white border border-[#E9DED5] hover:border-[#D9A51C]/50 transition-all duration-200 shadow-sm hover:shadow-md hover:-translate-y-0.5"
              >
                {/* Header info */}
                <div className="flex items-center justify-between mb-2">
                  <span className="font-black text-[#2B1A15] text-sm tracking-tight">
                    {order.order_number}
                  </span>
                  <div className="flex items-center gap-1.5 text-xs">
                    <Clock
                      className={`w-3.5 h-3.5 ${
                        isUrgent ? "text-[#D9362B]" : "text-[#806D63]"
                      }`}
                    />
                    <span
                      className={`font-mono ${
                        isUrgent ? "text-[#D9362B] font-bold" : "text-[#806D63]"
                      }`}
                    >
                      {formatElapsedAgo(
                        order.placed_at,
                        currentTime || Date.parse(order.placed_at) || 0
                      )}
                    </span>
                  </div>
                </div>

                {/* Customer name & type */}
                <div className="flex items-center justify-between text-xs mb-3">
                  <span className="font-semibold text-[#2B1A15] truncate max-w-[140px]">
                    {order.customer?.name || "Guest"}
                  </span>
                  <div className="flex items-center gap-1">
                    {(order.tax_amount || 0) > 0 && (
                      <span className="px-1.5 py-0.5 rounded-md bg-[#F5EDE4] text-[#3A2018] text-[10px] font-bold">
                        Tax
                      </span>
                    )}
                    {(order.delivery_fee || 0) > 0 && (
                      <span className="px-1.5 py-0.5 rounded-md bg-[#D9362B]/10 text-[#D9362B] text-[10px] font-bold">
                        Del
                      </span>
                    )}
                    {(order.tip_amount || 0) > 0 && (
                      <span className="px-1.5 py-0.5 rounded-md bg-[#D9A51C]/15 text-[#3A2018] text-[10px] font-bold">
                        Tip
                      </span>
                    )}
                    <span
                      className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${
                        order.order_type === "delivery"
                          ? "bg-[#D9362B] text-white"
                          : order.order_type === "pickup"
                            ? "bg-[#4D8A35] text-white"
                            : "bg-[#3A2018] text-white"
                      }`}
                    >
                      {order.order_type === "dine_in"
                        ? "Dine-in"
                        : order.order_type === "pickup"
                          ? "Pickup"
                          : "Delivery"}
                    </span>
                    {order.order_type === "dine_in" ? (
                      <span className="px-2 py-0.5 rounded-md bg-[#F5EDE4] text-[#3A2018] text-[10px] font-bold">
                        {order.table_label?.trim()
                          ? `Table ${order.table_label}`
                          : "No table"}
                      </span>
                    ) : null}
                  </div>
                </div>
                {order.order_type === "dine_in" || order.placed_by_name ? (
                  <div className="mb-2 text-[10px] font-medium text-[#806D63]">
                    {order.order_type === "dine_in" ? "By staff" : "Placed by"}
                    {order.placed_by_name ? ` · ${order.placed_by_name}` : ""}
                  </div>
                ) : null}

                {isPrepaidPaymentMethod(order.payment_method) ? (
                  <div className="mb-3 flex flex-wrap items-center gap-1.5">
                    <span className="px-1.5 py-0.5 rounded-md bg-[#3A2018] text-white text-[10px] font-bold">
                      {paymentMethodLabel(order.payment_method)}
                    </span>
                    <span
                      className={`px-1.5 py-0.5 rounded-md text-[10px] font-bold ${
                        order.payment_status === "completed"
                          ? "bg-[#4D8A35]/15 text-[#4D8A35]"
                          : "bg-[#D9A51C]/20 text-[#3A2018]"
                      }`}
                    >
                      {order.payment_status === "completed"
                        ? "Paid"
                        : isTransferPaymentMethod(order.payment_method)
                          ? "Check payment"
                          : "Pending"}
                    </span>
                    {order.payment_transaction_id ? (
                      <span className="max-w-full truncate font-mono text-[10px] text-[#806D63]">
                        TXID {order.payment_transaction_id}
                      </span>
                    ) : null}
                  </div>
                ) : null}

                {/* Order items summary */}
                <div className="p-2.5 rounded-xl bg-white border border-[#E9DED5] mb-3 space-y-1">
                  {(order.items || []).slice(0, 4).map((item, idx) => (
                    <div
                      key={idx}
                      className="text-xs text-[#2B1A15] flex items-center justify-between"
                    >
                      <span className="truncate pr-2">
                        <strong className="text-[#D9A51C] mr-1.5">
                          {item.quantity}x
                        </strong>
                        {item.item_name}
                      </span>
                    </div>
                  ))}
                  {(order.items || []).length > 4 && (
                    <p className="text-[10px] text-[#806D63]">
                      +{order.items.length - 4} more
                    </p>
                  )}
                  {order.special_instructions && (
                    <p className="text-[10px] text-[#806D63] italic pt-1 truncate">
                      &quot;{order.special_instructions}&quot;
                    </p>
                  )}
                </div>

                {/* Price and actions */}
                <div className="flex items-center justify-between pt-1 gap-2">
                  <div>
                    <span className="text-sm font-bold font-mono text-[#2B1A15]">
                      {formatCurrency(order.total)}
                    </span>
                    <div className="mt-0.5 flex flex-wrap gap-x-1.5 text-[9px] font-semibold text-[#806D63]">
                      {(order.tax_amount || 0) > 0 ? (
                        <span>Tax {formatCurrency(order.tax_amount)}</span>
                      ) : null}
                      {(order.delivery_fee || 0) > 0 ? (
                        <span>Del {formatCurrency(order.delivery_fee)}</span>
                      ) : null}
                      {(order.tip_amount || 0) > 0 ? (
                        <span className="text-[#D9A51C]">
                          Tip {formatCurrency(order.tip_amount)}
                        </span>
                      ) : null}
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 flex-wrap justify-end">
                    {canCancel && (
                      <button
                        onClick={() => {
                          if (
                            !window.confirm(
                              `Cancel order ${order.order_number}? This cannot be undone from the board.`
                            )
                          ) {
                            return;
                          }
                          onAdvanceStatus(order.id, "cancelled");
                        }}
                        className="p-1.5 rounded-lg bg-[#D9362B]/10 hover:bg-[#D9362B]/20 text-[#D9362B] transition-colors"
                        title="Cancel order"
                      >
                        <Ban className="w-3.5 h-3.5" />
                      </button>
                    )}
                    <button
                      onClick={() => onSelectOrder(order.id)}
                      className="p-1.5 rounded-lg bg-[#F5EDE4] hover:bg-[#E9DED5] text-[#806D63] hover:text-[#3A2018] transition-colors"
                      title="Inspect order"
                    >
                      <Eye className="w-3.5 h-3.5" />
                    </button>

                    {nextStatusKey && nextStatusLabel && (
                      <button
                        onClick={() => onAdvanceStatus(order.id, nextStatusKey)}
                        className="px-2.5 py-1.5 rounded-lg bg-[#3A2018] hover:bg-[#4A2A20] text-white text-xs font-bold flex items-center gap-1 active:scale-95 transition-all"
                      >
                        <span>{nextStatusLabel}</span>
                        <ChevronRight className="w-3 h-3 stroke-[3]" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}

export function KanbanBoard() {
  const { orders, setSelectedOrderId, updateOrderStatus } = useRestaurant();
  const [currentTime, setCurrentTime] = React.useState<number>(0);

  React.useEffect(() => {
    const tick = () => setCurrentTime(Date.now());
    const timeout = window.setTimeout(tick, 0);
    const interval = window.setInterval(tick, 30000);
    return () => {
      window.clearTimeout(timeout);
      window.clearInterval(interval);
    };
  }, []);

  const columns: {
    title: string;
    status: OrderStatus;
    accentColor: string;
    headerBg: string;
    nextLabel?: string;
    nextStatus?: OrderStatus;
  }[] = [
    {
      title: "New Orders",
      status: "pending",
      accentColor: "bg-[#D9A51C]",
      headerBg: "bg-[#D9A51C]/10",
      nextLabel: "Accept",
      nextStatus: "confirmed",
    },
    {
      title: "Confirmed",
      status: "confirmed",
      accentColor: "bg-[#3A2018]",
      headerBg: "bg-[#3A2018]/[0.08]",
      nextLabel: "Cook",
      nextStatus: "preparing",
    },
    {
      title: "In Kitchen",
      status: "preparing",
      accentColor: "bg-[#806D63]",
      headerBg: "bg-[#F5EDE4]",
      nextLabel: "Ready",
      nextStatus: "ready",
    },
    {
      title: "Ready to Dispatch",
      status: "ready",
      accentColor: "bg-[#4D8A35]",
      headerBg: "bg-[#4D8A35]/10",
      nextLabel: "Dispatch",
      nextStatus: "out_for_delivery",
    },
    {
      title: "Out for Delivery",
      status: "out_for_delivery",
      accentColor: "bg-[#D9A51C]",
      headerBg: "bg-[#F5EDE4]",
      nextLabel: "Deliver",
      nextStatus: "delivered",
    },
  ];

  return (
    <div className="flex gap-4 overflow-x-auto pb-4 pt-1">
      {columns.map((col) => {
        const colOrders = orders.filter((o) => o.status === col.status);
        return (
          <KanbanColumn
            key={col.status}
            title={col.title}
            count={colOrders.length}
            orders={colOrders}
            statusKey={col.status}
            accentColor={col.accentColor}
            headerBg={col.headerBg}
            onSelectOrder={setSelectedOrderId}
            onAdvanceStatus={updateOrderStatus}
            nextStatusLabel={col.nextLabel}
            nextStatusKey={col.nextStatus}
            currentTime={currentTime}
          />
        );
      })}
    </div>
  );
}
