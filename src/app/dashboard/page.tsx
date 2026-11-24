"use client";

import React from "react";
import Link from "next/link";
import {
  DollarSign,
  ShoppingBag,
  ChefHat,
  ChevronRight,
  PackageCheck,
  Eye,
  AlertCircle,
} from "lucide-react";
import { useRestaurant } from "@/lib/store";
import { formatCurrency } from "@/lib/utils";

export default function DashboardPage() {
  const {
    orders,
    analytics,
    restaurant,
    setSelectedOrderId,
    updateOrderStatus,
  } = useRestaurant();

  const pendingOrders = orders.filter((o) => o.status === "pending");
  const cookingOrders = orders.filter((o) => o.status === "preparing");
  const readyOrders = orders.filter((o) => o.status === "ready");
  const activeOrdersCount = orders.filter(
    (o) => o.status !== "delivered" && o.status !== "cancelled"
  ).length;

  return (
    <div className="space-y-6">
      {/* Top Banner with Quick Simulation */}
      <div className="relative flex flex-col items-start justify-between gap-4 overflow-hidden rounded-3xl border border-[#E9DED5] bg-white p-6 transition-shadow duration-300 hover:shadow-[0_12px_32px_rgba(58,32,24,0.06)] md:flex-row md:items-center">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="flex items-center gap-1 rounded-full border border-[#4D8A35]/30 bg-[#4D8A35]/15 px-2.5 py-0.5 text-xs font-bold text-[#4D8A35]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#4D8A35]"></span>
              Store Active
            </span>
            <span className="text-xs text-[#806D63]">
              {restaurant.address}
            </span>
          </div>
          <h2 className="text-2xl font-black tracking-tight text-[#3A2018]">
            Welcome back to {restaurant.name}
          </h2>
          <p className="text-xs text-[#806D63]">
            You currently have{" "}
            <strong className="font-bold text-[#3A2018]">
              {activeOrdersCount} active orders
            </strong>{" "}
            in progress. Kitchen queue is running smoothly.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Link
            href="/dashboard/orders"
            className="dashboard-btn flex items-center gap-1.5 rounded-xl bg-[#3A2018] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#4A2A20] hover:shadow-md"
          >
            <span>Live Kanban Board</span>
            <ChevronRight className="h-4 w-4" />
          </Link>
        </div>
      </div>

      {/* Metrics Row */}
      <div className="dashboard-stagger grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="dashboard-card-interactive p-5">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-xs font-semibold text-[#806D63]">
              Today&apos;s Revenue
            </span>
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#F5EDE4] text-[#3A2018] transition group-hover:scale-105">
              <DollarSign className="h-4 w-4" />
            </div>
          </div>
          <div className="font-mono text-2xl font-black tracking-tight text-[#2B1A15]">
            {formatCurrency(analytics.today_revenue)}
          </div>
          <p className="mt-1 text-[11px] font-medium text-[#4D8A35]">
            +{analytics.revenue_growth_percentage}% vs yesterday
          </p>
        </div>

        <div className="dashboard-card-interactive p-5">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-xs font-semibold text-[#806D63]">
              Active Orders
            </span>
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#F5EDE4] text-[#3A2018]">
              <ShoppingBag className="h-4 w-4" />
            </div>
          </div>
          <div className="font-mono text-2xl font-black tracking-tight text-[#2B1A15]">
            {activeOrdersCount}
          </div>
          <p className="mt-1 text-[11px] text-[#806D63]">
            {pendingOrders.length} pending action
          </p>
        </div>

        <div className="dashboard-card-interactive p-5">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-xs font-semibold text-[#806D63]">
              In Kitchen (Cooking)
            </span>
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#F5EDE4] text-[#D9A51C]">
              <ChefHat className="h-4 w-4" />
            </div>
          </div>
          <div className="font-mono text-2xl font-black tracking-tight text-[#2B1A15]">
            {cookingOrders.length}
          </div>
          <p className="mt-1 text-[11px] text-[#806D63]">
            Avg prep: {analytics.avg_prep_time_minutes}m
          </p>
        </div>

        <div className="dashboard-card-interactive p-5">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-xs font-semibold text-[#806D63]">
              Ready for Dispatch
            </span>
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#4D8A35]/10 text-[#4D8A35]">
              <PackageCheck className="h-4 w-4" />
            </div>
          </div>
          <div className="font-mono text-2xl font-black tracking-tight text-[#2B1A15]">
            {readyOrders.length}
          </div>
          <p className="mt-1 text-[11px] text-[#806D63]">
            Riders assigned & waiting
          </p>
        </div>
      </div>

      {/* Grid: Immediate Action Queue + Live Kitchen Orders */}
      <div className="dashboard-stagger grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Urgent Action Feed */}
        <div className="dashboard-card space-y-4 p-6">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-[#3A2018] flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-[#D9A51C]" />
                Pending Confirmation ({pendingOrders.length})
              </h3>
              <p className="text-xs text-[#806D63]">
                New incoming orders requiring manager acceptance
              </p>
            </div>
            <Link
              href="/dashboard/orders"
              className="text-xs text-[#3A2018] hover:text-[#D9A51C] font-semibold"
            >
              View all &rarr;
            </Link>
          </div>

          <div className="space-y-3">
            {pendingOrders.length === 0 ? (
              <div className="p-8 rounded-2xl border border-dashed border-[#E9DED5] text-center text-xs text-[#806D63]">
                No pending orders. All orders have been accepted!
              </div>
            ) : (
              pendingOrders.map((order) => (
                <div
                  key={order.id}
                  className="p-4 rounded-2xl bg-[#FFFCF7] border border-[#D9A51C]/40 flex items-center justify-between gap-4"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-bold text-[#2B1A15] text-sm">
                        {order.order_number}
                      </span>
                      <span className="text-[11px] px-2 py-0.5 rounded bg-[#D9A51C]/15 text-[#3A2018] font-semibold">
                        {order.order_type === "dine_in"
                          ? order.table_label?.trim()
                            ? `Dine-in · ${order.table_label}`
                            : "Dine-in"
                          : order.order_type}
                      </span>
                    </div>
                    <p className="text-xs text-[#2B1A15] font-medium">
                      {order.customer.name} &bull;{" "}
                      <span className="text-[#806D63] font-mono">
                        {formatCurrency(order.total)}
                      </span>
                    </p>
                    <p className="text-xs text-[#806D63] truncate max-w-xs">
                      {order.items.map((i) => `${i.quantity}x ${i.item_name}`).join(", ")}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setSelectedOrderId(order.id)}
                      className="p-2 rounded-xl bg-[#F5EDE4] hover:bg-[#E9DED5] text-[#806D63] hover:text-[#3A2018]"
                      title="Inspect"
                    >
                      <Eye className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => updateOrderStatus(order.id, "confirmed")}
                      className="px-3 py-2 rounded-xl bg-[#3A2018] hover:bg-[#4A2A20] text-white text-xs font-bold active:scale-95 transition-all"
                    >
                      Accept Order
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Kitchen Station Queue */}
        <div className="dashboard-card space-y-4 p-6">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-[#3A2018] flex items-center gap-2">
                <ChefHat className="w-4 h-4 text-[#D9A51C]" />
                Kitchen Preparation Queue ({cookingOrders.length})
              </h3>
              <p className="text-xs text-[#806D63]">
                Dishes actively being grilled, fried, and assembled
              </p>
            </div>
            <Link
              href="/dashboard/orders"
              className="text-xs text-[#3A2018] hover:text-[#D9A51C] font-semibold"
            >
              Open Kitchen KDS &rarr;
            </Link>
          </div>

          <div className="space-y-3">
            {cookingOrders.length === 0 ? (
              <div className="p-8 rounded-2xl border border-dashed border-[#E9DED5] text-center text-xs text-[#806D63]">
                No tickets currently in kitchen. All caught up!
              </div>
            ) : (
              cookingOrders.map((order) => (
                <div
                  key={order.id}
                  className="p-4 rounded-2xl bg-[#FFFCF7] border border-[#E9DED5] flex items-center justify-between gap-4"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-bold text-[#2B1A15] text-sm">
                        {order.order_number}
                      </span>
                      <span className="text-[11px] px-2 py-0.5 rounded bg-[#D9A51C]/15 text-[#3A2018] font-semibold">
                        Cooking
                      </span>
                    </div>
                    <p className="text-xs text-[#2B1A15] font-medium">
                      {order.customer.name}
                    </p>
                    <div className="text-xs text-[#806D63] space-y-0.5">
                      {order.items.map((i, idx) => (
                        <div key={idx} className="font-semibold">
                          &bull; {i.quantity}x {i.item_name}
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setSelectedOrderId(order.id)}
                      className="p-2 rounded-xl bg-[#F5EDE4] hover:bg-[#E9DED5] text-[#806D63] hover:text-[#3A2018]"
                      title="Inspect"
                    >
                      <Eye className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => updateOrderStatus(order.id, "ready")}
                      className="px-3 py-2 rounded-xl bg-[#4D8A35] hover:bg-[#5A9A40] text-white text-xs font-bold active:scale-95 transition-all"
                    >
                      Mark Ready
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
