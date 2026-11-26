import type { Order, OrderAddress, PaymentMethod } from "@/types";
import {
  clearCustomerTokens,
  getCustomerAccessToken,
  getCustomerRefreshToken,
  saveCustomerTokens,
} from "@/lib/customer-session";

function apiBase(): string {
  return process.env.NEXT_PUBLIC_API_URL || "/api/proxy/api";
}

async function refreshCustomerAccess(): Promise<boolean> {
  const refresh = getCustomerRefreshToken();
  if (!refresh) return false;
  try {
    const res = await fetch(`${apiBase()}/auth/jwt/refresh/`, {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ refresh }),
      cache: "no-store",
    });
    if (!res.ok) {
      clearCustomerTokens();
      return false;
    }
    const data = (await res.json()) as { access?: string; refresh?: string };
    if (!data.access) {
      clearCustomerTokens();
      return false;
    }
    saveCustomerTokens(
      data.access,
      typeof data.refresh === "string" ? data.refresh : refresh
    );
    return true;
  } catch {
    clearCustomerTokens();
    return false;
  }
}

export type CustomerProfile = {
  id: number;
  email: string;
  full_name: string;
  phone: string;
  loyalty_points?: number;
  loyalty_tier?: string;
  orders_count?: number;
  lifetime_spend?: number;
  favorites_count?: number;
};

export type LoyaltySummary = {
  loyalty_points: number;
  loyalty_tier: string;
  orders_count: number;
  lifetime_spend: number;
  favorites_count: number;
  points_per_rupees: number;
};

export type CustomerLoyaltyReward = {
  id: number;
  restaurant_id: number;
  title: string;
  description: string;
  points_cost: number;
  image_url: string;
  menu_item_id: number | null;
  menu_item_name: string | null;
  menu_item_price: number | null;
};

export type CustomerOrderLine = {
  item_name: string;
  quantity: number;
  total_price: number;
  unit_price?: number;
  notes?: string;
  modifiers?: { name: string; price_adjustment: number }[];
};

export type CustomerOrderSummary = {
  id: number;
  order_number: string;
  placed_at: string;
  status: string;
  order_type: string;
  total: number;
  items: CustomerOrderLine[];
  loyalty_points_awarded: number;
  payment_method: string;
};

export type CustomerOrderDetail = CustomerOrderSummary & {
  payment_status: string;
  subtotal: number;
  delivery_fee: number;
  tax_amount: number;
  discount_amount: number;
  tip_amount: number;
  special_instructions?: string;
  delivery_address?: {
    label: string;
    address_line_1: string;
    address_line_2?: string;
    city: string;
  };
};

export type PaymentMethodDetails = {
  account_number: string;
  account_title: string;
  label: string;
};

export type PaymentMethodsPayload = {
  methods: PaymentMethod[];
  till_methods: PaymentMethod[];
  details: Partial<Record<PaymentMethod, PaymentMethodDetails>>;
};

export type CartLinePayload = {
  menu_item_id: number;
  quantity: number;
  notes?: string;
  modifiers: { modifier_id: number }[];
  loyalty_reward_id?: number;
};

export class PaymentInitiateError extends Error {
  orderId: number;
  constructor(orderId: number, message: string) {
    super(message);
    this.name = "PaymentInitiateError";
    this.orderId = orderId;
  }
}

const ALLOWED = new Set<string>([
  "cod",
  "jazzcash",
  "easypaisa",
  "jazzcash_transfer",
  "easypaisa_transfer",
]);

async function parseError(res: Response): Promise<string> {
  try {
    const data = (await res.json()) as Record<string, unknown>;
    if (typeof data.detail === "string") return data.detail;
    if (Array.isArray(data.detail)) return data.detail.map(String).join(" ");
    const parts: string[] = [];
    for (const [k, v] of Object.entries(data)) {
      if (Array.isArray(v)) parts.push(`${k}: ${v.map(String).join(", ")}`);
      else if (typeof v === "string") parts.push(`${k}: ${v}`);
    }
    if (parts.length) return parts.join(" ");
  } catch {
    /* ignore */
  }
  return `Request failed (${res.status})`;
}

async function customerFetch<T>(
  path: string,
  init: RequestInit = {},
  auth = false,
  retried = false
): Promise<T> {
  const headers = new Headers(init.headers);
  if (!headers.has("Accept")) headers.set("Accept", "application/json");
  const isForm = typeof FormData !== "undefined" && init.body instanceof FormData;
  if (!isForm && init.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  if (auth) {
    const token = getCustomerAccessToken();
    if (!token) throw new Error("Sign in to continue.");
    headers.set("Authorization", `Bearer ${token}`);
  }

  let pathNorm = path.startsWith("/") ? path : `/${path}`;
  if (!pathNorm.endsWith("/") && !pathNorm.includes("?")) {
    pathNorm = `${pathNorm}/`;
  }

  const res = await fetch(`${apiBase()}${pathNorm}`, {
    ...init,
    headers,
    cache: "no-store",
  });

  if (res.status === 401 && auth) {
    if (!retried && (await refreshCustomerAccess())) {
      return customerFetch<T>(path, init, auth, true);
    }
    clearCustomerTokens();
    throw new Error("Session expired. Please sign in again.");
  }
  if (!res.ok) throw new Error(await parseError(res));
  if (res.status === 204) return undefined as T;
  return (await res.json()) as T;
}

function pickPaymentRedirect(data: unknown): string | null {
  if (!data || typeof data !== "object") return null;
  const row = data as Record<string, unknown>;
  for (const key of ["redirect_url", "payment_url", "checkout_url", "deep_link", "url"]) {
    const v = row[key];
    if (typeof v === "string" && /^https?:\/\//i.test(v.trim())) return v.trim();
  }
  return null;
}

function mapAddress(raw: Record<string, unknown>): OrderAddress {
  return {
    id: Number(raw.id),
    label: String(raw.label || "home"),
    address_line_1: String(raw.address_line_1 || ""),
    address_line_2: raw.address_line_2 ? String(raw.address_line_2) : undefined,
    city: String(raw.city || ""),
    is_default: Boolean(raw.is_default),
    latitude:
      raw.latitude === null || raw.latitude === undefined || raw.latitude === ""
        ? null
        : Number(raw.latitude),
    longitude:
      raw.longitude === null ||
      raw.longitude === undefined ||
      raw.longitude === ""
        ? null
        : Number(raw.longitude),
  };
}

function mapCustomer(raw: Record<string, unknown>): CustomerProfile {
  const nested =
    raw.customer_profile && typeof raw.customer_profile === "object"
      ? (raw.customer_profile as Record<string, unknown>)
      : {};
  return {
    id: Number(raw.id),
    email: String(raw.email || ""),
    full_name: String(
      nested.full_name || raw.full_name || raw.name || ""
    ),
    phone: String(nested.phone || raw.phone || ""),
    loyalty_points: Number(
      nested.loyalty_points ?? raw.loyalty_points ?? 0
    ),
    loyalty_tier: String(
      nested.loyalty_tier || raw.loyalty_tier || "Member"
    ),
    orders_count: Number(nested.orders_count ?? raw.orders_count ?? 0),
    lifetime_spend: Number(
      nested.lifetime_spend ?? raw.lifetime_spend ?? 0
    ),
    favorites_count: Number(
      nested.favorites_count ?? raw.favorites_count ?? 0
    ),
  };
}

function unwrapList<T>(data: unknown): T[] {
  if (Array.isArray(data)) return data as T[];
  if (data && typeof data === "object") {
    const row = data as { results?: T[] };
    if (Array.isArray(row.results)) return row.results;
  }
  return [];
}

export async function customerRegister(input: {
  email: string;
  password: string;
  full_name: string;
  phone?: string;
}): Promise<void> {
  const body: Record<string, string> = {
    email: input.email.trim(),
    password: input.password,
    re_password: input.password,
    full_name: input.full_name.trim(),
    role: "customer",
  };
  const phone = input.phone?.trim();
  if (phone) body.phone = phone;
  await customerFetch("/auth/users/", {
    method: "POST",
    body: JSON.stringify(body),
  });
}

export async function customerLogin(
  email: string,
  password: string
): Promise<void> {
  const data = await customerFetch<{ access: string; refresh: string }>(
    "/auth/jwt/create/",
    {
      method: "POST",
      body: JSON.stringify({ email: email.trim(), password }),
    }
  );
  saveCustomerTokens(data.access, data.refresh);
}

export async function customerLoginWithGoogle(input: {
  idToken: string;
  restaurantId: number;
}): Promise<void> {
  const data = await customerFetch<{ access: string; refresh: string }>(
    "/auth/google/",
    {
      method: "POST",
      body: JSON.stringify({
        id_token: input.idToken,
        restaurant_id: input.restaurantId,
      }),
    }
  );
  saveCustomerTokens(data.access, data.refresh);
}

export async function customerGuestCheckout(input: {
  restaurantId: number;
  full_name: string;
  phone: string;
  address_line_1: string;
  address_line_2?: string;
  city: string;
  latitude?: number | null;
  longitude?: number | null;
}): Promise<OrderAddress> {
  const body: Record<string, unknown> = {
    restaurant_id: input.restaurantId,
    full_name: input.full_name.trim(),
    phone: input.phone.trim(),
    address_line_1: input.address_line_1.trim(),
    city: input.city.trim() || "City",
    label: "other",
  };
  if (input.address_line_2?.trim()) {
    body.address_line_2 = input.address_line_2.trim();
  }
  if (input.latitude != null && Number.isFinite(input.latitude)) {
    body.latitude = Number(input.latitude.toFixed(6));
  }
  if (input.longitude != null && Number.isFinite(input.longitude)) {
    body.longitude = Number(input.longitude.toFixed(6));
  }
  const data = await customerFetch<{
    access: string;
    refresh: string;
    address: Record<string, unknown>;
  }>("/accounts/guest-checkout/", {
    method: "POST",
    body: JSON.stringify(body),
  });
  saveCustomerTokens(data.access, data.refresh);
  return mapAddress(data.address);
}

export async function customerLogout(): Promise<void> {
  clearCustomerTokens();
}

export async function fetchCustomerMe(): Promise<CustomerProfile> {
  try {
    const raw = await customerFetch<Record<string, unknown>>(
      "/accounts/me/",
      {},
      true
    );
    return mapCustomer(raw);
  } catch {
    const raw = await customerFetch<Record<string, unknown>>(
      "/auth/users/me/",
      {},
      true
    );
    return mapCustomer(raw);
  }
}

export async function fetchCustomerAddresses(): Promise<OrderAddress[]> {
  const data = await customerFetch<unknown>("/accounts/addresses/", {}, true);
  return unwrapList<Record<string, unknown>>(data).map(mapAddress);
}

export async function createCustomerAddress(input: {
  label?: string;
  address_line_1: string;
  address_line_2?: string;
  city: string;
  is_default?: boolean;
  latitude?: number | null;
  longitude?: number | null;
}): Promise<OrderAddress> {
  const body: Record<string, unknown> = {
    label: (input.label || "home").toLowerCase(),
    address_line_1: input.address_line_1.trim(),
    city: input.city.trim() || "City",
    is_default: input.is_default ?? true,
  };
  if (input.address_line_2?.trim()) {
    body.address_line_2 = input.address_line_2.trim();
  }
  if (input.latitude != null && Number.isFinite(input.latitude)) {
    body.latitude = input.latitude;
  }
  if (input.longitude != null && Number.isFinite(input.longitude)) {
    body.longitude = input.longitude;
  }
  const raw = await customerFetch<Record<string, unknown>>(
    "/accounts/addresses/",
    { method: "POST", body: JSON.stringify(body) },
    true
  );
  return mapAddress(raw);
}

export async function setDefaultCustomerAddress(
  id: number
): Promise<OrderAddress> {
  const raw = await customerFetch<Record<string, unknown>>(
    `/accounts/addresses/${id}/set_default/`,
    { method: "POST" },
    true
  );
  return mapAddress(raw);
}

export async function fetchPublicPaymentMethods(
  slug: string
): Promise<PaymentMethodsPayload> {
  try {
    const data = await customerFetch<{
      methods?: string[];
      till_methods?: string[];
      details?: Record<string, PaymentMethodDetails>;
    }>(`/restaurant/${encodeURIComponent(slug)}/payment-methods/`);
    const filter = (list?: string[]) =>
      (list || [])
        .map(String)
        .filter((m): m is PaymentMethod => ALLOWED.has(m));
    const methods = filter(data.methods);
    const till_methods = filter(data.till_methods);
    const details: PaymentMethodsPayload["details"] = {};
    const rawDetails = data.details || {};
    for (const method of [...methods, ...till_methods]) {
      const row = rawDetails[method];
      if (row?.account_number) {
        details[method] = {
          account_number: String(row.account_number),
          account_title: String(row.account_title || ""),
          label: String(row.label || method),
        };
      }
    }
    return {
      methods: methods.length ? methods : ["cod"],
      till_methods: till_methods.length ? till_methods : ["cod"],
      details,
    };
  } catch {
    return { methods: ["cod"], till_methods: ["cod"], details: {} };
  }
}

export type LiveVoucher = {
  id: number;
  code: string;
  description: string;
  discount_type: string;
  discount_value: number;
  max_discount: number | null;
  min_subtotal: number;
  allow_guests: boolean;
  allow_customers: boolean;
  valid_until: string | null;
};

export async function fetchLiveVouchers(
  restaurantId: number,
  audience: "guest" | "customer" = "guest"
): Promise<LiveVoucher[]> {
  try {
    const data = await customerFetch<unknown>(
      `/vouchers/?restaurant_id=${restaurantId}&audience=${audience}`
    );
    return unwrapList<Record<string, unknown>>(data).map((raw) => ({
      id: Number(raw.id),
      code: String(raw.code ?? "").toUpperCase(),
      description: String(raw.description ?? ""),
      discount_type: String(raw.discount_type ?? "fixed"),
      discount_value: Number(raw.discount_value ?? 0),
      max_discount:
        raw.max_discount != null && raw.max_discount !== ""
          ? Number(raw.max_discount)
          : null,
      min_subtotal: Number(raw.min_subtotal ?? 0),
      allow_guests: raw.allow_guests !== false,
      allow_customers: raw.allow_customers !== false,
      valid_until: raw.valid_until ? String(raw.valid_until) : null,
    }));
  } catch {
    return [];
  }
}

export function formatVoucherOffer(v: LiveVoucher): string {
  if (v.discount_type === "percent") {
    const cap =
      v.max_discount != null && Number.isFinite(v.max_discount)
        ? ` (max ${v.max_discount})`
        : "";
    return `${v.discount_value}% off${cap}`;
  }
  return `${v.discount_value} off`;
}

export async function validateVoucher(input: {
  code: string;
  subtotal: number;
  restaurant_id: number;
}): Promise<{ discount_amount?: number; message?: string }> {
  return customerFetch("/orders/validate-voucher/", {
    method: "POST",
    body: JSON.stringify({
      code: input.code.trim(),
      subtotal: input.subtotal,
      restaurant_id: input.restaurant_id,
    }),
  }, true);
}

function mapOrderLite(
  raw: Record<string, unknown>,
  paymentMethod: PaymentMethod
): Pick<Order, "id" | "order_number" | "total" | "status" | "payment_method" | "payment_status" | "order_type"> {
  return {
    id: Number(raw.id),
    order_number: String(raw.order_number || raw.id),
    total: Number(raw.total ?? 0),
    status: (raw.status as Order["status"]) || "pending",
    payment_method: paymentMethod,
    payment_status: (raw.payment_status as Order["payment_status"]) || "pending",
    order_type: (raw.order_type as Order["order_type"]) || "pickup",
  };
}

export async function createCustomerOrder(input: {
  restaurant_id: number;
  order_type: "delivery" | "pickup";
  delivery_address_id?: number | null;
  special_instructions?: string;
  tip_amount?: number;
  voucher_code?: string;
  items: CartLinePayload[];
}): Promise<Record<string, unknown>> {
  const payload: Record<string, unknown> = {
    restaurant_id: input.restaurant_id,
    order_type: input.order_type,
    tip_amount: input.order_type === "delivery" ? input.tip_amount || 0 : 0,
    items: input.items.map((item) => {
      const isReward = item.loyalty_reward_id != null;
      const row: Record<string, unknown> = {
        menu_item_id: item.menu_item_id,
        quantity: isReward ? 1 : item.quantity,
        modifiers: isReward ? [] : item.modifiers,
      };
      if (item.notes?.trim()) row.notes = item.notes.trim();
      if (isReward) row.loyalty_reward_id = item.loyalty_reward_id;
      return row;
    }),
  };
  if (input.order_type === "delivery" && input.delivery_address_id != null) {
    payload.delivery_address_id = input.delivery_address_id;
  }
  if (input.special_instructions?.trim()) {
    payload.special_instructions = input.special_instructions.trim();
  }
  if (input.voucher_code?.trim()) {
    payload.voucher_code = input.voucher_code.trim();
  }
  return customerFetch<Record<string, unknown>>(
    "/orders/",
    { method: "POST", body: JSON.stringify(payload) },
    true
  );
}

export async function initiateCustomerPayment(input: {
  order_id: number;
  method: PaymentMethod;
  transfer_reference?: string;
  proof_file?: File | null;
}): Promise<{ redirectUrl: string | null }> {
  const isTransfer =
    input.method === "jazzcash_transfer" ||
    input.method === "easypaisa_transfer";

  try {
    if (isTransfer && input.proof_file) {
      const form = new FormData();
      form.append("order_id", String(input.order_id));
      form.append("method", input.method);
      if (input.transfer_reference?.trim()) {
        form.append("transfer_reference", input.transfer_reference.trim());
      }
      form.append("proof_image", input.proof_file);
      const pay = await customerFetch<unknown>(
        "/payments/initiate/",
        { method: "POST", body: form },
        true
      );
      return { redirectUrl: pickPaymentRedirect(pay) };
    }

    const body: Record<string, unknown> = {
      order_id: input.order_id,
      method: input.method,
    };
    if (isTransfer && input.transfer_reference?.trim()) {
      body.transfer_reference = input.transfer_reference.trim();
    }
    const pay = await customerFetch<unknown>(
      "/payments/initiate/",
      { method: "POST", body: JSON.stringify(body) },
      true
    );
    return { redirectUrl: pickPaymentRedirect(pay) };
  } catch (e) {
    throw new PaymentInitiateError(
      input.order_id,
      e instanceof Error ? e.message : "Payment request failed"
    );
  }
}

export async function placeCustomerOrder(input: {
  restaurant_id: number;
  order_type: "delivery" | "pickup";
  delivery_address_id?: number | null;
  special_instructions?: string;
  tip_amount?: number;
  voucher_code?: string;
  items: CartLinePayload[];
  payment_method: PaymentMethod;
  transfer_reference?: string;
  proof_file?: File | null;
}): Promise<{
  order: ReturnType<typeof mapOrderLite>;
  redirectUrl: string | null;
}> {
  const raw = await createCustomerOrder(input);
  let redirectUrl: string | null = null;
  try {
    const pay = await initiateCustomerPayment({
      order_id: Number(raw.id),
      method: input.payment_method,
      transfer_reference: input.transfer_reference,
      proof_file: input.proof_file,
    });
    redirectUrl = pay.redirectUrl;
  } catch (e) {
    if (e instanceof PaymentInitiateError) {
      throw e;
    }
    throw e;
  }

  try {
    const detail = await customerFetch<Record<string, unknown>>(
      `/orders/${raw.id}/`,
      {},
      true
    );
    return {
      order: mapOrderLite(detail, input.payment_method),
      redirectUrl,
    };
  } catch {
    return {
      order: mapOrderLite(raw, input.payment_method),
      redirectUrl,
    };
  }
}

export async function fetchCustomerLoyalty(): Promise<LoyaltySummary> {
  const raw = await customerFetch<Record<string, unknown>>(
    "/accounts/profile/loyalty/",
    {},
    true
  );
  return {
    loyalty_points: Number(raw.loyalty_points ?? 0),
    loyalty_tier: String(raw.loyalty_tier || "Member"),
    orders_count: Number(raw.orders_count ?? 0),
    lifetime_spend: Number(raw.lifetime_spend ?? 0),
    favorites_count: Number(raw.favorites_count ?? 0),
    points_per_rupees: Number(raw.points_per_rupees ?? 100),
  };
}

export async function fetchCustomerLoyaltyRewards(): Promise<
  CustomerLoyaltyReward[]
> {
  const data = await customerFetch<unknown>("/accounts/rewards/", {}, true);
  return unwrapList<Record<string, unknown>>(data).map((r) => ({
    id: Number(r.id),
    restaurant_id: Number(r.restaurant_id),
    title: String(r.title ?? ""),
    description: String(r.description ?? ""),
    points_cost: Number(r.points_cost ?? 0),
    image_url: String(r.image_url ?? ""),
    menu_item_id: r.menu_item_id != null ? Number(r.menu_item_id) : null,
    menu_item_name: r.menu_item_name ? String(r.menu_item_name) : null,
    menu_item_price:
      r.menu_item_price != null ? Number(r.menu_item_price) : null,
  }));
}

export async function redeemCustomerLoyaltyReward(rewardId: number): Promise<{
  id: number;
  points_spent: number;
  loyalty_points: number;
  order_id: number | null;
  order_number: string | null;
  message?: string;
}> {
  const raw = await customerFetch<Record<string, unknown>>(
    `/accounts/rewards/${rewardId}/redeem/`,
    { method: "POST", body: JSON.stringify({}) },
    true
  );
  return {
    id: Number(raw.id),
    points_spent: Number(raw.points_spent ?? 0),
    loyalty_points: Number(raw.loyalty_points ?? 0),
    order_id: raw.order_id != null ? Number(raw.order_id) : null,
    order_number: raw.order_number ? String(raw.order_number) : null,
    message: typeof raw.message === "string" ? raw.message : undefined,
  };
}

function mapCustomerOrderLines(
  rawItems: unknown
): CustomerOrderLine[] {
  if (!Array.isArray(rawItems)) return [];
  return (rawItems as Record<string, unknown>[]).map((item) => {
    const mods = Array.isArray(item.modifiers) ? item.modifiers : [];
    return {
      item_name: String(item.item_name || "Item"),
      quantity: Number(item.quantity || 1),
      unit_price: Number(item.unit_price || 0),
      total_price: Number(item.total_price || item.unit_price || 0),
      notes: item.notes ? String(item.notes) : undefined,
      modifiers: mods.map((m) => {
        const mod = m as Record<string, unknown>;
        return {
          name: String(mod.modifier_name || mod.name || "Add-on"),
          price_adjustment: Number(mod.price_adjustment || 0),
        };
      }),
    };
  });
}

function mapCustomerOrderSummary(
  raw: Record<string, unknown>
): CustomerOrderSummary {
  return {
    id: Number(raw.id),
    order_number: String(raw.order_number || ""),
    placed_at: String(raw.placed_at || ""),
    status: String(raw.status || "pending"),
    order_type: String(raw.order_type || "delivery"),
    total: Number(raw.total || 0),
    items: mapCustomerOrderLines(raw.items),
    loyalty_points_awarded: Number(raw.loyalty_points_awarded ?? 0),
    payment_method: String(raw.payment_method || "cod"),
  };
}

function mapCustomerOrderDetail(
  raw: Record<string, unknown>
): CustomerOrderDetail {
  const addressRaw = raw.delivery_address as Record<string, unknown> | null;
  return {
    ...mapCustomerOrderSummary(raw),
    payment_status: String(raw.payment_status || "pending"),
    subtotal: Number(raw.subtotal || 0),
    delivery_fee: Number(raw.delivery_fee || 0),
    tax_amount: Number(raw.tax_amount || 0),
    discount_amount: Number(raw.discount_amount || 0),
    tip_amount: Number(raw.tip_amount || 0),
    special_instructions: raw.special_instructions
      ? String(raw.special_instructions)
      : undefined,
    delivery_address: addressRaw
      ? {
          label: String(addressRaw.label || ""),
          address_line_1: String(addressRaw.address_line_1 || ""),
          address_line_2: addressRaw.address_line_2
            ? String(addressRaw.address_line_2)
            : undefined,
          city: String(addressRaw.city || ""),
        }
      : undefined,
  };
}

export async function fetchCustomerOrders(): Promise<CustomerOrderSummary[]> {
  const data = await customerFetch<unknown>("/orders/", {}, true);
  return unwrapList<Record<string, unknown>>(data).map(mapCustomerOrderSummary);
}

export async function fetchCustomerActiveOrders(): Promise<
  CustomerOrderSummary[]
> {
  const data = await customerFetch<unknown>("/orders/active/", {}, true);
  return unwrapList<Record<string, unknown>>(data).map(mapCustomerOrderSummary);
}

export async function fetchCustomerOrderDetail(
  orderId: number
): Promise<CustomerOrderDetail> {
  const raw = await customerFetch<Record<string, unknown>>(
    `/orders/${orderId}/`,
    {},
    true
  );
  return mapCustomerOrderDetail(raw);
}
