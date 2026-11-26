import type { AnalyticsSummary, Order } from "@/types";
import { emptyAnalytics } from "@/lib/defaults";

export type AnalyticsRange = {
  fromMs: number;
  toMs: number;
};

/** 12-hour clock labels for the revenue chart (matches ops header clock). */
export function formatHourLabel(hour24: number): string {
  const h = ((hour24 % 24) + 24) % 24;
  if (h === 0) return "12 AM";
  if (h < 12) return `${h} AM`;
  if (h === 12) return "12 PM";
  return `${h - 12} PM`;
}

const CATEGORY_COLORS = [
  "#3A2018",
  "#D9A51C",
  "#4D8A35",
  "#D9362B",
  "#806D63",
  "#C4A35A",
];

function inRange(order: Order, range: AnalyticsRange) {
  const placed = Date.parse(order.placed_at);
  return (
    Number.isFinite(placed) &&
    placed >= range.fromMs &&
    placed <= range.toMs &&
    order.status !== "cancelled"
  );
}

export function rangeForToday(nowMs: number): AnalyticsRange {
  const start = new Date(nowMs);
  start.setHours(0, 0, 0, 0);
  const end = new Date(nowMs);
  end.setHours(23, 59, 59, 999);
  return { fromMs: start.getTime(), toMs: end.getTime() };
}

export function rangeForWeek(nowMs: number): AnalyticsRange {
  const end = new Date(nowMs);
  end.setHours(23, 59, 59, 999);
  const start = new Date(end);
  start.setDate(start.getDate() - 6);
  start.setHours(0, 0, 0, 0);
  return { fromMs: start.getTime(), toMs: end.getTime() };
}

export function rangeFromLocalInputs(
  fromLocal: string,
  untilLocal: string
): AnalyticsRange | null {
  if (!fromLocal || !untilLocal) return null;
  const from = new Date(fromLocal);
  const until = new Date(untilLocal);
  if (Number.isNaN(from.getTime()) || Number.isNaN(until.getTime())) return null;
  if (from.getTime() > until.getTime()) return null;
  return { fromMs: from.getTime(), toMs: until.getTime() };
}

export type FeeBreakdown = {
  tax_total: number;
  tax_orders: number;
  delivery_total: number;
  delivery_orders: number;
  tip_total: number;
  tip_orders: number;
};

export function buildAnalyticsSummary(
  orders: Order[],
  range: AnalyticsRange | null,
  mode: "today" | "week" | "custom" = "today"
): AnalyticsSummary & FeeBreakdown {
  if (!range) {
    return {
      ...emptyAnalytics,
      tax_total: 0,
      tax_orders: 0,
      delivery_total: 0,
      delivery_orders: 0,
      tip_total: 0,
      tip_orders: 0,
    };
  }

  const scoped = orders.filter((o) => inRange(o, range));
  const revenue = scoped.reduce((sum, o) => sum + Number(o.total || 0), 0);
  const count = scoped.length;

  let tax_total = 0;
  let tax_orders = 0;
  let delivery_total = 0;
  let delivery_orders = 0;
  let tip_total = 0;
  let tip_orders = 0;
  for (const o of scoped) {
    const tax = Number(o.tax_amount || 0);
    const delivery = Number(o.delivery_fee || 0);
    const tip = Number(o.tip_amount || 0);
    if (tax > 0) {
      tax_total += tax;
      tax_orders += 1;
    }
    if (delivery > 0) {
      delivery_total += delivery;
      delivery_orders += 1;
    }
    if (tip > 0) {
      tip_total += tip;
      tip_orders += 1;
    }
  }

  const hourlyMap = new Map<number, { revenue: number; orders: number }>();
  const dailyMap = new Map<string, { revenue: number; orders: number }>();
  for (const o of scoped) {
    const d = new Date(o.placed_at);
    const hourNum = d.getHours();
    const dayKey = d.toLocaleDateString(undefined, {
      weekday: "short",
      month: "short",
      day: "numeric",
    });
    const hourRow = hourlyMap.get(hourNum) || { revenue: 0, orders: 0 };
    hourRow.revenue += Number(o.total || 0);
    hourRow.orders += 1;
    hourlyMap.set(hourNum, hourRow);
    const dayRow = dailyMap.get(dayKey) || { revenue: 0, orders: 0 };
    dayRow.revenue += Number(o.total || 0);
    dayRow.orders += 1;
    dailyMap.set(dayKey, dayRow);
  }

  const hourly_sales = Array.from({ length: 24 }, (_, h) => {
    const row = hourlyMap.get(h) || { revenue: 0, orders: 0 };
    return {
      hour: formatHourLabel(h),
      revenue: row.revenue,
      orders: row.orders,
    };
  });

  const weekly_revenue = Array.from(dailyMap.entries()).map(([day, row]) => ({
    day,
    revenue: row.revenue,
    orders: row.orders,
  }));

  const itemMap = new Map<
    string,
    {
      id: number;
      name: string;
      category: string;
      orders_count: number;
      revenue: number;
    }
  >();
  const categoryMap = new Map<string, number>();
  for (const o of scoped) {
    for (const item of o.items || []) {
      const key = item.item_name || `item-${item.menu_item_id}`;
      const prev = itemMap.get(key) || {
        id: item.menu_item_id || item.id,
        name: item.item_name || "Item",
        category: "Menu",
        orders_count: 0,
        revenue: 0,
      };
      prev.orders_count += item.quantity;
      prev.revenue += Number(item.total_price || 0);
      itemMap.set(key, prev);
      categoryMap.set(
        prev.category,
        (categoryMap.get(prev.category) || 0) + Number(item.total_price || 0)
      );
    }
  }

  const popular_items = Array.from(itemMap.values())
    .sort((a, b) => b.orders_count - a.orders_count || b.revenue - a.revenue)
    .slice(0, 8);

  const categoryTotal = Array.from(categoryMap.values()).reduce(
    (s, n) => s + n,
    0
  );
  const category_distribution = Array.from(categoryMap.entries())
    .map(([name, value], i) => ({
      name,
      percentage:
        categoryTotal > 0 ? Math.round((value / categoryTotal) * 100) : 0,
      color: CATEGORY_COLORS[i % CATEGORY_COLORS.length],
    }))
    .sort((a, b) => b.percentage - a.percentage);

  const span = Math.max(1, range.toMs - range.fromMs);
  const prevRange = {
    fromMs: range.fromMs - span,
    toMs: range.fromMs - 1,
  };
  const prevOrders = orders.filter((o) => inRange(o, prevRange));
  const prevRevenue = prevOrders.reduce((s, o) => s + Number(o.total || 0), 0);
  const prevCount = prevOrders.length;
  const revenue_growth_percentage =
    prevRevenue > 0
      ? Math.round(((revenue - prevRevenue) / prevRevenue) * 1000) / 10
      : revenue > 0
        ? 100
        : 0;
  const orders_growth_percentage =
    prevCount > 0
      ? Math.round(((count - prevCount) / prevCount) * 1000) / 10
      : count > 0
        ? 100
        : 0;

  void mode;

  return {
    today_revenue: revenue,
    today_orders_count: count,
    avg_ticket_size: count > 0 ? Math.round(revenue / count) : 0,
    avg_prep_time_minutes: 0,
    revenue_growth_percentage,
    orders_growth_percentage,
    hourly_sales,
    weekly_revenue,
    popular_items,
    category_distribution,
    tax_total,
    tax_orders,
    delivery_total,
    delivery_orders,
    tip_total,
    tip_orders,
  };
}
