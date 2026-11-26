import type { AnalyticsSummary, RestaurantSettings } from "@/types";

/** Default weekly hours (matches public Visit section). */
export const DEFAULT_OPERATING_HOURS: RestaurantSettings["operating_hours"] = {
  Monday: { open: "12:00", close: "23:30", is_closed: false },
  Tuesday: { open: "12:00", close: "23:30", is_closed: false },
  Wednesday: { open: "12:00", close: "23:30", is_closed: false },
  Thursday: { open: "12:00", close: "23:30", is_closed: false },
  Friday: { open: "12:00", close: "00:30", is_closed: false },
  Saturday: { open: "12:00", close: "00:30", is_closed: false },
  Sunday: { open: "13:00", close: "23:00", is_closed: false },
};

/** Empty shell until restaurant settings load from Django. */
export const emptyRestaurant: RestaurantSettings = {
  id: 0,
  name: "",
  slug: "",
  phone: "",
  email: "",
  address: "",
  website: "",
  facebook_url: "",
  instagram_url: "",
  maps_url: "",
  logo_url: "",
  android_apk_url: "",
  android_app_version: "",
  android_package_name: "",
  is_active: false,
  delivery_fee: 100,
  min_order_amount: 500,
  delivery_radius_km: 8,
  tax_rate: 16,
  digital_tax_rate: 8,
  estimated_prep_time_minutes: 35,
  operating_hours: DEFAULT_OPERATING_HOURS,
};

export const emptyAnalytics: AnalyticsSummary = {
  today_revenue: 0,
  today_orders_count: 0,
  avg_ticket_size: 0,
  avg_prep_time_minutes: 0,
  revenue_growth_percentage: 0,
  orders_growth_percentage: 0,
  tax_total: 0,
  tax_orders: 0,
  delivery_total: 0,
  delivery_orders: 0,
  tip_total: 0,
  tip_orders: 0,
  hourly_sales: [],
  weekly_revenue: [],
  popular_items: [],
  category_distribution: [],
};

export type CustomerRecord = {
  id: number;
  name: string;
  email: string;
  phone: string;
  orders_count: number;
  lifetime_spend: number;
  loyalty_points: number;
  favorites_count: number;
  favorite_item: string;
  tier: string;
  last_order: string;
  address: string;
};
