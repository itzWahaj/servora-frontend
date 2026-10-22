"use client";

import React, { useState } from "react";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import {
  TrendingUp,
  DollarSign,
  ShoppingBag,
  Clock,
  Award,
  ArrowUpRight,
} from "lucide-react";
import { useRestaurant } from "@/lib/store";
import { formatCurrency } from "@/lib/utils";

export function AnalyticsCharts() {
  const { analytics } = useRestaurant();
  const [timeRange, setTimeRange] = useState<"today" | "week">("today");

  const statCards = [
    {
      label: "Today's Gross Revenue",
      value: formatCurrency(analytics.today_revenue),
      growth: `+${analytics.revenue_growth_percentage}% vs yesterday`,
      icon: DollarSign,
      color: "text-[#3A2018]",
      bgColor: "bg-[#F5EDE4]",
      borderColor: "border-[#E9DED5]",
    },
    {
      label: "Total Orders Today",
      value: analytics.today_orders_count.toString(),
      growth: `+${analytics.orders_growth_percentage}% vs yesterday`,
      icon: ShoppingBag,
      color: "text-[#4D8A35]",
      bgColor: "bg-[#4D8A35]/10",
      borderColor: "border-[#E9DED5]",
    },
    {
      label: "Average Ticket Size",
      value: formatCurrency(analytics.avg_ticket_size),
      growth: "Stable",
      icon: TrendingUp,
      color: "text-[#D9A51C]",
      bgColor: "bg-[#D9A51C]/10",
      borderColor: "border-[#E9DED5]",
    },
    {
      label: "Avg Kitchen Prep Time",
      value: `${analytics.avg_prep_time_minutes} mins`,
      growth: "-1.8 mins faster",
      icon: Clock,
      color: "text-[#806D63]",
      bgColor: "bg-[#F5EDE4]",
      borderColor: "border-[#E9DED5]",
    },
  ];

  const chartData =
    timeRange === "today"
      ? analytics.hourly_sales
      : analytics.weekly_revenue.map((item) => ({
          hour: item.day,
          revenue: item.revenue,
          orders: item.orders,
        }));

  return (
    <div className="space-y-6">
      {/* KPI Cards */}
      <div className="dashboard-stagger grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {statCards.map((stat, i) => {
          const Icon = stat.icon;
          return (
            <div
              key={i}
              className={`p-5 rounded-3xl bg-white border ${stat.borderColor} shadow-sm relative overflow-hidden group hover:border-[#D9A51C]/40 transition-all`}
            >
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-semibold text-[#806D63]">
                  {stat.label}
                </span>
                <div
                  className={`w-9 h-9 rounded-xl ${stat.bgColor} flex items-center justify-center ${stat.color}`}
                >
                  <Icon className="w-4 h-4" />
                </div>
              </div>

              <div className="text-2xl font-black font-mono text-[#2B1A15] tracking-tight mb-2">
                {stat.value}
              </div>

              <div className="flex items-center gap-1 text-[11px] text-[#4D8A35] font-medium">
                <ArrowUpRight className="w-3.5 h-3.5" />
                <span>{stat.growth}</span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Main Revenue Chart */}
      <div className="p-6 rounded-3xl bg-white border border-[#E9DED5] shadow-sm">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6">
          <div>
            <h3 className="text-base font-bold text-[#3A2018]">
              Revenue & Sales Velocity
            </h3>
            <p className="text-xs text-[#806D63]">
              Sales volume distribution across operating hours
            </p>
          </div>

          <div className="flex items-center gap-1.5 p-1 rounded-xl bg-[#F5EDE4] border border-[#E9DED5] text-xs">
            <button
              onClick={() => setTimeRange("today")}
              className={`px-3 py-1 rounded-lg font-semibold transition-colors ${
                timeRange === "today"
                  ? "bg-[#3A2018] text-white font-bold"
                  : "text-[#806D63] hover:text-[#3A2018]"
              }`}
            >
              Today (Hourly)
            </button>
            <button
              onClick={() => setTimeRange("week")}
              className={`px-3 py-1 rounded-lg font-semibold transition-colors ${
                timeRange === "week"
                  ? "bg-[#3A2018] text-white font-bold"
                  : "text-[#806D63] hover:text-[#3A2018]"
              }`}
            >
              This Week
            </button>
          </div>
        </div>

        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={chartData}>
              <defs>
                <linearGradient id="colorRev" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#3A2018" stopOpacity={0.25} />
                  <stop offset="95%" stopColor="#3A2018" stopOpacity={0.0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#E9DED5" />
              <XAxis
                dataKey="hour"
                stroke="#806D63"
                fontSize={12}
                tickLine={false}
              />
              <YAxis
                stroke="#806D63"
                fontSize={12}
                tickLine={false}
                tickFormatter={(v) => `Rs.${v >= 1000 ? `${v / 1000}k` : v}`}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: "#FFFFFF",
                  borderColor: "#E9DED5",
                  borderRadius: "16px",
                  fontSize: "12px",
                  color: "#2B1A15",
                }}
                formatter={(value) => [formatCurrency(Number(value) || 0), "Revenue"]}
              />
              <Area
                type="monotone"
                dataKey="revenue"
                stroke="#3A2018"
                strokeWidth={3}
                fillOpacity={1}
                fill="url(#colorRev)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Grid: Popular Items + Category Distribution */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Popular items leaderboards */}
        <div className="lg:col-span-2 p-6 rounded-3xl bg-white border border-[#E9DED5] shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-base font-bold text-[#3A2018] flex items-center gap-2">
                <Award className="w-4 h-4 text-[#D9A51C]" />
                Best Selling Items
              </h3>
              <p className="text-xs text-[#806D63]">
                Top menu items ranked by order frequency and sales volume
              </p>
            </div>
          </div>

          <div className="divide-y divide-[#E9DED5]">
            {analytics.popular_items.map((item, idx) => (
              <div
                key={item.id}
                className="py-3 flex items-center justify-between gap-4"
              >
                <div className="flex items-center gap-3">
                  <span className="w-6 h-6 rounded-full bg-[#F5EDE4] text-[#806D63] text-xs font-bold flex items-center justify-center font-mono">
                    #{idx + 1}
                  </span>
                  <div>
                    <p className="text-sm font-bold text-[#2B1A15]">
                      {item.name}
                    </p>
                    <p className="text-xs text-[#806D63]">{item.category}</p>
                  </div>
                </div>

                <div className="text-right">
                  <p className="font-mono text-sm font-bold text-[#2B1A15]">
                    {formatCurrency(item.revenue)}
                  </p>
                  <p className="text-xs text-[#D9A51C]">
                    {item.orders_count} orders
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Category Share Donut */}
        <div className="p-6 rounded-3xl bg-white border border-[#E9DED5] shadow-sm flex flex-col justify-between">
          <div>
            <h3 className="text-base font-bold text-[#3A2018] mb-1">
              Sales by Category
            </h3>
            <p className="text-xs text-[#806D63] mb-4">
              Share of revenue by kitchen station
            </p>

            <div className="h-44 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={analytics.category_distribution}
                    dataKey="percentage"
                    nameKey="name"
                    innerRadius={45}
                    outerRadius={70}
                    paddingAngle={4}
                  >
                    {analytics.category_distribution.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#FFFFFF",
                      borderColor: "#E9DED5",
                      borderRadius: "12px",
                      fontSize: "12px",
                      color: "#2B1A15",
                    }}
                    formatter={(val) => [`${val}%`, "Share"]}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="space-y-2 pt-2 border-t border-[#E9DED5]">
            {analytics.category_distribution.map((cat, i) => (
              <div
                key={i}
                className="flex items-center justify-between text-xs text-[#2B1A15]"
              >
                <div className="flex items-center gap-2">
                  <span
                    className="w-2.5 h-2.5 rounded-full"
                    style={{ backgroundColor: cat.color }}
                  ></span>
                  <span>{cat.name}</span>
                </div>
                <span className="font-mono font-bold text-[#2B1A15]">
                  {cat.percentage}%
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
