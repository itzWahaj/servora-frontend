"use client";

import React from "react";
import Link from "next/link";
import { Download, Table2 } from "lucide-react";
import { AnalyticsCharts } from "@/components/analytics/AnalyticsCharts";
import { useRestaurant } from "@/lib/store";

export default function AnalyticsPage() {
  const { restaurant } = useRestaurant();
  const handleExport = () => {
    alert(`Exporting CSV sales report for ${restaurant.name || "restaurant"}...`);
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-black text-[#3A2018] tracking-tight flex items-center gap-2">
            Business Analytics & Revenue Intelligence
          </h1>
          <p className="text-xs text-[#806D63]">
            Real-time sales velocity, product performance, and peak ordering trends
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/dashboard/analytics/audit"
            className="dashboard-btn flex items-center gap-2 rounded-xl border border-[#3A2018]/15 bg-[#3A2018] px-3.5 py-2 text-xs font-semibold text-[#F5EDE4] transition hover:bg-[#2B1A15]"
          >
            <Table2 className="h-3.5 w-3.5 text-[#D9A51C]" />
            <span>Order audit</span>
          </Link>
          <button
            onClick={handleExport}
            className="dashboard-btn flex items-center gap-2 rounded-xl border border-[#E9DED5] bg-[#F5EDE4] px-3.5 py-2 text-xs font-semibold text-[#3A2018] hover:border-[#D9A51C]/40 hover:bg-[#E9DED5]"
          >
            <Download className="w-3.5 h-3.5 text-[#D9A51C]" />
            <span>Export CSV Report</span>
          </button>
        </div>
      </div>

      {/* Main Charts Suite */}
      <AnalyticsCharts />
    </div>
  );
}
