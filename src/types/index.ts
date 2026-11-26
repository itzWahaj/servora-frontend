export type OrderStatus =
  | "pending"
  | "confirmed"
  | "preparing"
  | "ready"
  | "out_for_delivery"
  | "delivered"
  | "cancelled";

export type OrderType = "delivery" | "pickup" | "dine_in";

export type PaymentMethod =
  | "cod"
  | "jazzcash"
  | "easypaisa"
  | "jazzcash_transfer"
  | "easypaisa_transfer";

export type PaymentStatus = "pending" | "completed" | "failed" | "refunded";

export interface ItemModifier {
  id: number;
  group_name: string; // e.g. "Size", "Extras", "Sauce"
  name: string; // e.g. "Double Patty", "Extra Cheddar"
  price_adjustment: number;
  is_default: boolean;
  sort_order: number;
}

export interface MenuItem {
  id: number;
  category_id: number;
  category_name?: string;
  name: string;
  description: string;
  price: number;
  image_url: string;
  is_available: boolean;
  is_featured: boolean;
  prep_time_minutes: number;
  sort_order: number;
  allergens: string[];
  tags: string[];
  modifiers?: ItemModifier[];
}

export interface Category {
  id: number;
  name: string;
  slug: string;
  image_url: string;
  sort_order: number;
  is_active: boolean;
  items_count?: number;
}

export interface OrderItemModifier {
  id: number;
  modifier_name: string;
  price_adjustment: number;
}

export interface OrderItem {
  id: number;
  menu_item_id: number;
  item_name: string;
  unit_price: number;
  quantity: number;
  total_price: number;
  notes?: string;
  modifiers: OrderItemModifier[];
}

export interface OrderCustomer {
  id: number;
  name: string;
  phone: string;
  email: string;
}

export interface OrderAddress {
  id: number;
  label: string;
  address_line_1: string;
  address_line_2?: string;
  city: string;
  is_default?: boolean;
  /** Present when customer used “current location” / pin. */
  latitude?: number | null;
  longitude?: number | null;
}

export interface OrderRating {
  score: number;
  comment?: string;
}

export interface Order {
  id: number;
  order_number: string;
  customer: OrderCustomer;
  restaurant_id: number;
  status: OrderStatus;
  order_type: OrderType;
  subtotal: number;
  delivery_fee: number;
  tax_amount: number;
  discount_amount: number;
  tip_amount: number;
  total: number;
  special_instructions?: string;
  delivery_address?: OrderAddress;
  table_id?: number | null;
  table_label?: string;
  placed_by_id?: number | null;
  placed_by_name?: string | null;
  payment_id?: number | null;
  payment_method: PaymentMethod;
  payment_status: PaymentStatus;
  payment_transaction_id?: string | null;
  payment_proof_url?: string | null;
  placed_at: string;
  estimated_delivery?: string;
  items: OrderItem[];
  loyalty_points_awarded?: number;
  rating?: OrderRating | null;
}

export interface RestaurantTable {
  id: number;
  label: string;
  is_active: boolean;
  sort_order: number;
}

export type VoucherDiscountType = "fixed" | "percent";

export interface Voucher {
  id: number;
  restaurant_id: number;
  code: string;
  description: string;
  discount_type: VoucherDiscountType;
  discount_value: number | string;
  max_discount: number | string | null;
  min_subtotal: number | string;
  max_uses: number | null;
  uses_count: number;
  is_active: boolean;
  allow_guests: boolean;
  allow_customers: boolean;
  valid_from: string | null;
  valid_until: string | null;
  created_at: string;
  updated_at: string;
}

export interface VoucherWritePayload {
  code?: string;
  description?: string;
  discount_type?: VoucherDiscountType;
  discount_value?: number;
  max_discount?: number | null;
  min_subtotal?: number;
  max_uses?: number | null;
  is_active?: boolean;
  allow_guests?: boolean;
  allow_customers?: boolean;
  valid_from?: string | null;
  valid_until?: string | null;
}

export interface LoyaltyReward {
  id: number;
  restaurant_id: number;
  title: string;
  description: string;
  points_cost: number;
  image_url: string;
  is_active: boolean;
  sort_order: number;
  menu_item_id: number | null;
  menu_item_name: string | null;
  menu_item_price: number | string | null;
  created_at?: string;
  updated_at?: string;
}

export interface LoyaltyRewardWritePayload {
  title?: string;
  description?: string;
  points_cost?: number;
  image_url?: string;
  is_active?: boolean;
  sort_order?: number;
  menu_item_id?: number | null;
}

export interface StaffMembership {
  id: number;
  user_id: number;
  email: string;
  full_name: string;
  role: string;
  is_active: boolean;
  created_at?: string;
}

export interface RestaurantSettings {
  id: number;
  name: string;
  slug: string;
  phone: string;
  email: string;
  address: string;
  /** Optional official website */
  website: string;
  facebook_url: string;
  instagram_url: string;
  maps_url: string;
  logo_url: string;
  /** Direct APK or Play Store URL for this tenant’s customer app */
  android_apk_url: string;
  android_app_version: string;
  android_package_name: string;
  is_active: boolean; // Accept online orders toggle
  delivery_fee: number;
  min_order_amount: number;
  delivery_radius_km: number;
  /** Cash / standard PRA restaurant rate (typically 16%) */
  tax_rate: number;
  /** Digital payment PRA rate — card/wallet/QR (typically 8%) */
  digital_tax_rate: number;
  estimated_prep_time_minutes: number;
  operating_hours: {
    [day: string]: {
      open: string;
      close: string;
      is_closed: boolean;
    };
  };
}

export interface AnalyticsSummary {
  today_revenue: number;
  today_orders_count: number;
  avg_ticket_size: number;
  avg_prep_time_minutes: number;
  revenue_growth_percentage: number;
  orders_growth_percentage: number;
  tax_total: number;
  tax_orders: number;
  delivery_total: number;
  delivery_orders: number;
  tip_total: number;
  tip_orders: number;
  hourly_sales: {
    hour: string;
    revenue: number;
    orders: number;
  }[];
  weekly_revenue: {
    day: string;
    revenue: number;
    orders: number;
  }[];
  popular_items: {
    id: number;
    name: string;
    category: string;
    orders_count: number;
    revenue: number;
  }[];
  category_distribution: {
    name: string;
    percentage: number;
    color: string;
  }[];
}
