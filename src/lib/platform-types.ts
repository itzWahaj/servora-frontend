export type PlatformRestaurantStats = {
  staff_count: number;
  customer_count: number;
  total_orders: number;
  active_orders: number;
  revenue: number;
  menu_items: number;
  categories: number;
};

export type PlatformRestaurant = {
  id: number;
  name: string;
  slug: string;
  description?: string;
  address: string;
  phone: string;
  email?: string;
  website?: string;
  facebook_url?: string;
  instagram_url?: string;
  maps_url?: string;
  logo_url?: string;
  android_apk_url?: string;
  android_app_version?: string;
  android_package_name?: string;
  is_active: boolean;
  is_accepting_orders: boolean;
  delivery_fee?: string | number;
  min_order_amount?: string | number;
  delivery_radius_km?: number;
  estimated_delivery_minutes?: number;
  tax_rate?: string | number;
  digital_tax_rate?: string | number;
  owners?: {
    id: number;
    email: string;
    role: string;
    full_name?: string;
    phone?: string;
    is_active?: boolean;
  }[];
  payment_settings?: import("@/lib/payment-types").RestaurantPaymentSettings;
  stats?: PlatformRestaurantStats;
  recent_audit?: {
    id: number;
    action: string;
    summary: string;
    actor_email?: string | null;
    created_at: string;
  }[];
};

export type PlatformOverview = {
  generated_at: string;
  restaurants: {
    total: number;
    active: number;
    disabled: number;
    paused: number;
    healthy?: number;
    health_score?: number;
  };
  orders: {
    active: number;
    last_24h: number;
    revenue_24h: number;
  };
  users: {
    platform_admins: number;
    staff_memberships: number;
    customers: number;
    total?: number;
  };
  glossary?: {
    pause: string;
    disable: string;
  };
  top_restaurants_7d: {
    id: number;
    name: string;
    slug: string;
    is_active: boolean;
    is_accepting_orders: boolean;
    order_count: number;
  }[];
  needs_attention: {
    id: number;
    name: string;
    slug: string;
    is_active: boolean;
    is_accepting_orders: boolean;
  }[];
  recent_audit: {
    id: number;
    action: string;
    summary: string;
    restaurant_id?: number | null;
    restaurant_name?: string | null;
    actor_email?: string | null;
    created_at: string;
  }[];
};

export type PlatformAuditEvent = {
  id: number;
  action: string;
  action_display: string;
  summary: string;
  metadata: Record<string, unknown>;
  ip_address?: string | null;
  restaurant_id?: number | null;
  restaurant_name?: string | null;
  actor_email?: string | null;
  created_at: string;
};

export function formatPkr(n: number) {
  return `PKR ${Math.round(n).toLocaleString()}`;
}

export function formatWhen(iso: string) {
  try {
    return new Date(iso).toLocaleString();
  } catch {
    return iso;
  }
}

export function tenantLifecycleLabel(r: {
  is_active: boolean;
  is_accepting_orders: boolean;
}) {
  if (!r.is_active) return "Disabled";
  if (!r.is_accepting_orders) return "Orders paused";
  return "Live";
}
