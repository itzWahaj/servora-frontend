"use client";

import React, { useEffect, useMemo, useState } from "react";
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
  CalendarRange,
  Truck,
  Receipt,
  HeartHandshake,
  X,
} from "lucide-react";
import { useRestaurant } from "@/lib/store";
import { formatCurrency, cn } from "@/lib/utils";
import {
  buildAnalyticsSummary,
  rangeForToday,
  rangeForWeek,
  rangeFromLocalInputs,
} from "@/lib/analytics";
import { AnimatedModal } from "@/components/ui/AnimatedModal";

type TimeRange = "today" | "week" | "custom";

function toLocalInput(ms: number) {
  const d = new Date(ms);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function AnalyticsCharts() {
  const { orders } = useRestaurant();
  const [timeRange, setTimeRange] = useState<TimeRange>("today");
  const [customOpen, setCustomOpen] = useState(false);
  const [now, setNow] = useState<number | null>(null);
  const [customFrom, setCustomFrom] = useState("");
  const [customUntil, setCustomUntil] = useState("");
  const [appliedCustom, setAppliedCustom] = useState<{
    from: string;
    until: string;
  } | null>(null);
  const [modalError, setModalError] = useState("");

  useEffect(() => {
    const t = Date.now();
    const week = rangeForWeek(t);
    setNow(t);
    setCustomFrom(toLocalInput(week.fromMs));
    setCustomUntil(toLocalInput(week.toMs));
  }, []);

  const range = useMemo(() => {
    if (now == null) return null;
    if (timeRange === "today") return rangeForToday(now);
    if (timeRange === "week") return rangeForWeek(now);
    if (appliedCustom) {
      return (
        rangeFromLocalInputs(appliedCustom.from, appliedCustom.until) ||
        rangeForWeek(now)
      );
    }
    return rangeForWeek(now);
  }, [timeRange, appliedCustom, now]);

  const analytics = useMemo(
    () => buildAnalyticsSummary(orders, range, timeRange),
    [orders, range, timeRange]
  );

  const chartData =
    timeRange === "today"
      ? analytics.hourly_sales
      : analytics.weekly_revenue.map((item) => ({
          hour: item.day,
          revenue: item.revenue,
          orders: item.orders,
        }));

  const growthLabel =
    timeRange === "today"
      ? "vs yesterday"
      : timeRange === "week"
        ? "vs prior week"
        : "vs prior period";

  const rangeLabel =
    timeRange === "today"
      ? "Today"
      : timeRange === "week"
        ? "This week"
        : appliedCustom
          ? `${new Date(appliedCustom.from).toLocaleString(undefined, {
              month: "short",
              day: "numeric",
            })} → ${new Date(appliedCustom.until).toLocaleString(undefined, {
              month: "short",
              day: "numeric",
            })}`
          : "Custom range";

  const applyCustom = () => {
    setModalError("");
    const parsed = rangeFromLocalInputs(customFrom, customUntil);
    if (!parsed) {
      setModalError("Choose a valid from / until range.");
      return;
    }
    setAppliedCustom({ from: customFrom, until: customUntil });
    setTimeRange("custom");
    setCustomOpen(false);
  };

  const field =
    "mt-1.5 w-full rounded-xl border border-[#E9DED5] bg-[#FFFCF7] px-3 py-2.5 text-sm text-[#2B1A15] outline-none transition focus:border-[#D9A51C] focus:ring-2 focus:ring-[#D9A51C]/20";

  const statCards = [
    {
      label: `${rangeLabel} gross revenue`,
      value: formatCurrency(analytics.today_revenue),
      growth: `${analytics.revenue_growth_percentage >= 0 ? "+" : ""}${analytics.revenue_growth_percentage}% ${growthLabel}`,
      icon: DollarSign,
      color: "text-[#3A2018]",
      bgColor: "bg-[#F5EDE4]",
    },
    {
      label: `${rangeLabel} orders`,
      value: analytics.today_orders_count.toString(),
      growth: `${analytics.orders_growth_percentage >= 0 ? "+" : ""}${analytics.orders_growth_percentage}% ${growthLabel}`,
      icon: ShoppingBag,
      color: "text-[#4D8A35]",
      bgColor: "bg-[#4D8A35]/10",
    },
    {
      label: "Average ticket size",
      value: formatCurrency(analytics.avg_ticket_size),
      growth: "Across selected range",
      icon: TrendingUp,
      color: "text-[#D9A51C]",
      bgColor: "bg-[#D9A51C]/10",
    },
    {
      label: "Avg kitchen prep time",
      value: `${analytics.avg_prep_time_minutes} mins`,
      growth: "From completed tickets",
      icon: Clock,
      color: "text-[#806D63]",
      bgColor: "bg-[#F5EDE4]",
    },
  ];

  const feeCards = [
    {
      label: "Tax collected",
      value: formatCurrency(analytics.tax_total),
      meta: `${analytics.tax_orders} order${analytics.tax_orders === 1 ? "" : "s"}`,
      icon: Receipt,
    },
    {
      label: "Delivery charges",
      value: formatCurrency(analytics.delivery_total),
      meta: `${analytics.delivery_orders} order${analytics.delivery_orders === 1 ? "" : "s"}`,
      icon: Truck,
    },
    {
      label: "Tips",
      value: formatCurrency(analytics.tip_total),
      meta: `${analytics.tip_orders} order${analytics.tip_orders === 1 ? "" : "s"}`,
      icon: HeartHandshake,
    },
  ];

  return (
    <div className="space-y-6">
      <div className="dashboard-stagger grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {statCards.map((stat, i) => {
          const Icon = stat.icon;
          return (
            <div
              key={i}
              className="relative overflow-hidden rounded-3xl border border-[#E9DED5] bg-white p-5 shadow-sm transition-all hover:border-[#D9A51C]/40 group"
            >
              <div className="mb-3 flex items-center justify-between">
                <span className="text-xs font-semibold text-[#806D63]">
                  {stat.label}
                </span>
                <div
                  className={`flex h-9 w-9 items-center justify-center rounded-xl ${stat.bgColor} ${stat.color}`}
                >
                  <Icon className="h-4 w-4" />
                </div>
              </div>
              <div className="mb-2 font-mono text-2xl font-black tracking-tight text-[#2B1A15]">
                {stat.value}
              </div>
              <div className="flex items-center gap-1 text-[11px] font-medium text-[#4D8A35]">
                <ArrowUpRight className="h-3.5 w-3.5" />
                <span>{stat.growth}</span>
              </div>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {feeCards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className="rounded-3xl border border-[#E9DED5] bg-white p-5 shadow-sm"
            >
              <div className="mb-3 flex items-center justify-between">
                <span className="text-xs font-semibold text-[#806D63]">
                  {card.label}
                </span>
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#F5EDE4] text-[#3A2018]">
                  <Icon className="h-4 w-4 text-[#D9A51C]" />
                </div>
              </div>
              <div className="font-mono text-xl font-black text-[#2B1A15]">
                {card.value}
              </div>
              <p className="mt-1 text-[11px] font-semibold text-[#806D63]">
                {card.meta}
              </p>
            </div>
          );
        })}
      </div>

      <div className="rounded-3xl border border-[#E9DED5] bg-white p-6 shadow-sm">
        <div className="mb-6 flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h3 className="text-base font-bold text-[#3A2018]">
              Revenue & Sales Velocity
            </h3>
            <p className="text-xs text-[#806D63]">
              Sales volume for {rangeLabel.toLowerCase()}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-[#E9DED5] bg-[#F5EDE4] p-1 text-xs">
            <button
              type="button"
              onClick={() => setTimeRange("today")}
              className={cn(
                "rounded-lg px-3 py-1.5 font-semibold transition-colors",
                timeRange === "today"
                  ? "bg-[#3A2018] font-bold text-white"
                  : "text-[#806D63] hover:text-[#3A2018]"
              )}
            >
              Today (Hourly)
            </button>
            <button
              type="button"
              onClick={() => setTimeRange("week")}
              className={cn(
                "rounded-lg px-3 py-1.5 font-semibold transition-colors",
                timeRange === "week"
                  ? "bg-[#3A2018] font-bold text-white"
                  : "text-[#806D63] hover:text-[#3A2018]"
              )}
            >
              This Week
            </button>
            <button
              type="button"
              onClick={() => {
                setModalError("");
                setCustomOpen(true);
              }}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 font-semibold transition-colors",
                timeRange === "custom"
                  ? "bg-[#3A2018] font-bold text-white"
                  : "text-[#806D63] hover:text-[#3A2018]"
              )}
            >
              <CalendarRange className="h-3.5 w-3.5" />
              Custom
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
                fontSize={11}
                tickLine={false}
                interval={timeRange === "today" ? 1 : 0}
                minTickGap={8}
                angle={timeRange === "today" ? -35 : 0}
                textAnchor={timeRange === "today" ? "end" : "middle"}
                height={timeRange === "today" ? 52 : 30}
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
                formatter={(value) => [
                  formatCurrency(Number(value) || 0),
                  "Revenue",
                ]}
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

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="rounded-3xl border border-[#E9DED5] bg-white p-6 shadow-sm lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h3 className="flex items-center gap-2 text-base font-bold text-[#3A2018]">
                <Award className="h-4 w-4 text-[#D9A51C]" />
                Best Selling Items
              </h3>
              <p className="text-xs text-[#806D63]">
                Top menu items for the selected range
              </p>
            </div>
          </div>

          <div className="divide-y divide-[#E9DED5]">
            {analytics.popular_items.length === 0 ? (
              <p className="py-8 text-center text-sm text-[#806D63]">
                No item sales in this range yet.
              </p>
            ) : (
              analytics.popular_items.map((item, idx) => (
                <div
                  key={`${item.id}-${item.name}`}
                  className="flex items-center justify-between gap-4 py-3"
                >
                  <div className="flex items-center gap-3">
                    <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#F5EDE4] font-mono text-xs font-bold text-[#806D63]">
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
                      {item.orders_count} sold
                    </p>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="flex flex-col justify-between rounded-3xl border border-[#E9DED5] bg-white p-6 shadow-sm">
          <div>
            <h3 className="mb-1 text-base font-bold text-[#3A2018]">
              Sales by Category
            </h3>
            <p className="mb-4 text-xs text-[#806D63]">
              Share of revenue by kitchen station
            </p>
            <div className="h-44 w-full">
              {analytics.category_distribution.length === 0 ? (
                <p className="flex h-full items-center justify-center text-sm text-[#806D63]">
                  No category data yet
                </p>
              ) : (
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
              )}
            </div>
          </div>
          <div className="space-y-2 border-t border-[#E9DED5] pt-2">
            {analytics.category_distribution.map((cat, i) => (
              <div
                key={i}
                className="flex items-center justify-between text-xs text-[#2B1A15]"
              >
                <div className="flex items-center gap-2">
                  <span
                    className="h-2.5 w-2.5 rounded-full"
                    style={{ backgroundColor: cat.color }}
                  />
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

      <AnimatedModal
        open={customOpen}
        onClose={() => setCustomOpen(false)}
        labelledBy="analytics-date-title"
        sheetOnMobile
        panelClassName="w-full max-w-md overflow-hidden rounded-t-3xl border border-[#E9DED5] bg-[#FFFCF7] shadow-2xl sm:rounded-3xl"
      >
        <div className="flex items-start justify-between gap-3 border-b border-[#E9DED5] px-5 py-4">
          <div>
            <p className="text-[11px] font-semibold tracking-[0.18em] text-[#D9A51C] uppercase">
              Analytics
            </p>
            <h2
              id="analytics-date-title"
              className="mt-1 font-[family-name:var(--font-display)] text-xl font-bold text-[#2B1A15]"
            >
              Custom date range
            </h2>
            <p className="mt-1 text-xs text-[#806D63]">
              Filter revenue, fees, and charts between two dates.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setCustomOpen(false)}
            className="rounded-full border border-[#E9DED5] bg-white p-2 text-[#2B1A15]"
            aria-label="Close"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="space-y-4 px-5 py-5">
          <label className="block text-xs font-semibold text-[#806D63]">
            From
            <input
              type="datetime-local"
              className={field}
              value={customFrom}
              onChange={(e) => setCustomFrom(e.target.value)}
            />
          </label>
          <label className="block text-xs font-semibold text-[#806D63]">
            Until
            <input
              type="datetime-local"
              className={field}
              value={customUntil}
              onChange={(e) => setCustomUntil(e.target.value)}
            />
          </label>
          {modalError ? (
            <p className="text-sm font-medium text-[#D9362B]">{modalError}</p>
          ) : null}
          <div className="flex flex-wrap justify-end gap-2 border-t border-[#E9DED5] pt-4">
            <button
              type="button"
              onClick={() => setCustomOpen(false)}
              className="rounded-xl border border-[#E9DED5] px-4 py-2.5 text-sm font-semibold text-[#806D63]"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={applyCustom}
              className="rounded-xl bg-[#3A2018] px-5 py-2.5 text-sm font-bold text-white"
            >
              Apply range
            </button>
          </div>
        </div>
      </AnimatedModal>
    </div>
  );
}
