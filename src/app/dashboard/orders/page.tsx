"use client";

import React, { useState } from "react";
import {
  Kanban,
  Table as TableIcon,
} from "lucide-react";
import { KanbanBoard } from "@/components/orders/KanbanBoard";
import { OrdersTable } from "@/components/orders/OrdersTable";
import { useRestaurant } from "@/lib/store";

export default function OrdersPage() {
  const [viewMode, setViewMode] = useState<"kanban" | "table">("kanban");
  const { orders } = useRestaurant();

  const activeCount = orders.filter(
    (o) => o.status !== "delivered" && o.status !== "cancelled"
  ).length;

  return (
    <div className="space-y-5">
      {/* Page Header and View Switcher */}
      <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="flex items-center gap-2.5 text-xl font-black tracking-tight text-[#3A2018]">
            Order Operations & Live Dispatch
            <span className="rounded-full border border-[#D9A51C]/40 bg-[#D9A51C]/15 px-2.5 py-0.5 text-xs font-bold text-[#3A2018]">
              {activeCount} Active
            </span>
          </h1>
          <p className="text-xs text-[#806D63]">
            Real-time kitchen display system and courier coordination feed
          </p>
        </div>

        <div className="flex w-full items-center justify-between gap-3 sm:w-auto sm:justify-start">
          {/* Mode Switcher */}
          <div className="flex items-center rounded-xl border border-[#E9DED5] bg-white p-1 text-xs shadow-sm">
            <button
              onClick={() => setViewMode("kanban")}
              className={`dashboard-btn flex items-center gap-1.5 rounded-lg px-3 py-1.5 font-bold ${
                viewMode === "kanban"
                  ? "bg-[#3A2018] text-white shadow-sm"
                  : "text-[#806D63] hover:bg-[#F5EDE4] hover:text-[#3A2018]"
              }`}
            >
              <Kanban className="h-3.5 w-3.5" />
              <span>Live Kanban</span>
            </button>
            <button
              onClick={() => setViewMode("table")}
              className={`dashboard-btn flex items-center gap-1.5 rounded-lg px-3 py-1.5 font-bold ${
                viewMode === "table"
                  ? "bg-[#3A2018] text-white shadow-sm"
                  : "text-[#806D63] hover:bg-[#F5EDE4] hover:text-[#3A2018]"
              }`}
            >
              <TableIcon className="h-3.5 w-3.5" />
              <span>Data Table</span>
            </button>
          </div>
        </div>
      </div>

      {/* Render active view */}
      {viewMode === "kanban" ? <KanbanBoard /> : <OrdersTable />}
    </div>
  );
}
