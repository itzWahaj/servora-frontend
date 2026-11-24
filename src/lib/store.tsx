"use client";

import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useMemo,
} from "react";
import {
  Order,
  OrderStatus,
  MenuItem,
  Category,
  RestaurantSettings,
  AnalyticsSummary,
} from "@/types";
import {
  emptyRestaurant,
  emptyAnalytics,
  type CustomerRecord,
} from "./defaults";
import { loadMenuCatalog, saveMenuCatalog } from "./menuApi";
import { api } from "./api";
import {
  clearAuthStorage,
  getAccessToken,
  loadUserSession,
  mapApiUserToSession,
  saveTokens,
  saveUserSession,
  setActiveRestaurantId,
  type StoredUserSession,
} from "./auth";

export type UserSession = StoredUserSession;

interface RestaurantContextType {
  user: UserSession | null;
  authReady: boolean;
  login: (email: string, password: string) => Promise<StoredUserSession>;
  logout: () => void;
  setActiveRestaurant: (restaurantId: number) => Promise<void>;

  restaurant: RestaurantSettings;
  updateRestaurantSettings: (settings: Partial<RestaurantSettings>) => void;
  toggleRestaurantOnline: () => void;

  orders: Order[];
  refreshOrders: () => Promise<void>;
  updateOrderStatus: (orderId: number, newStatus: OrderStatus) => void;
  confirmPaymentReceived: (orderId: number) => Promise<void>;
  selectedOrderId: number | null;
  setSelectedOrderId: (id: number | null) => void;

  categories: Category[];
  menuItems: MenuItem[];
  menuLoading: boolean;
  menuError: string | null;
  refreshMenu: () => Promise<void>;
  addMenuItem: (item: Omit<MenuItem, "id">) => void;
  updateMenuItem: (id: number, item: Partial<MenuItem>) => void;
  deleteMenuItem: (id: number) => void;
  toggleItemAvailability: (id: number) => void;
  addCategory: (category: Omit<Category, "id">) => void;

  analytics: AnalyticsSummary;
  customers: CustomerRecord[];

  isSoundEnabled: boolean;
  toggleSound: () => void;
  playOrderBell: () => void;
  wsStatus: "connected" | "connecting" | "offline";
  activeFilterStatus: string;
  setActiveFilterStatus: (status: string) => void;
}

const RestaurantContext = createContext<RestaurantContextType | null>(null);

function playRestaurantChime() {
  if (typeof window === "undefined") return;
  try {
    const AudioContextClass =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioContextClass) return;

    const ctx = new AudioContextClass();
    const now = ctx.currentTime;
    const freqs = [880, 1760, 2640];
    freqs.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.2 / (i + 1), now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.2);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 1.3);
    });
  } catch (e) {
    console.warn("Audio chime unavailable:", e);
  }
}

function num(v: unknown, fallback = 0): number {
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
}

export function mapOrderFromApi(raw: Record<string, unknown>): Order {
  const customerRaw = (raw.customer || {}) as Record<string, unknown>;
  const addressRaw = raw.delivery_address as Record<string, unknown> | null;
  const ratingRaw = raw.rating as { score?: number; comment?: string } | null;
  const itemsRaw = Array.isArray(raw.items) ? raw.items : [];

  return {
    id: num(raw.id),
    order_number: String(raw.order_number ?? ""),
    customer: {
      id: num(customerRaw.id),
      name: String(customerRaw.name || customerRaw.email || "Guest"),
      phone: String(customerRaw.phone || ""),
      email: String(customerRaw.email || ""),
    },
    restaurant_id: num(raw.restaurant_id ?? raw.restaurant),
    status: (raw.status as Order["status"]) || "pending",
    order_type: (raw.order_type as Order["order_type"]) || "delivery",
    subtotal: num(raw.subtotal),
    delivery_fee: num(raw.delivery_fee),
    tax_amount: num(raw.tax_amount),
    discount_amount: num(raw.discount_amount),
    tip_amount: num(raw.tip_amount),
    total: num(raw.total),
    special_instructions: raw.special_instructions
      ? String(raw.special_instructions)
      : undefined,
    table_id:
      raw.table_id != null && raw.table_id !== ""
        ? Number(raw.table_id)
        : null,
    table_label: raw.table_label ? String(raw.table_label) : "",
    placed_by_id:
      raw.placed_by_id != null && raw.placed_by_id !== ""
        ? Number(raw.placed_by_id)
        : null,
    placed_by_name: raw.placed_by_name ? String(raw.placed_by_name) : null,
    delivery_address: addressRaw
      ? {
          id: num(addressRaw.id),
          label: String(addressRaw.label || ""),
          address_line_1: String(addressRaw.address_line_1 || ""),
          address_line_2: addressRaw.address_line_2
            ? String(addressRaw.address_line_2)
            : undefined,
          city: String(addressRaw.city || ""),
          latitude: (() => {
            if (
              addressRaw.latitude === null ||
              addressRaw.latitude === undefined ||
              addressRaw.latitude === ""
            ) {
              return null;
            }
            const n = Number(addressRaw.latitude);
            return Number.isFinite(n) ? n : null;
          })(),
          longitude: (() => {
            if (
              addressRaw.longitude === null ||
              addressRaw.longitude === undefined ||
              addressRaw.longitude === ""
            ) {
              return null;
            }
            const n = Number(addressRaw.longitude);
            return Number.isFinite(n) ? n : null;
          })(),
        }
      : undefined,
    payment_id:
      raw.payment_id != null && raw.payment_id !== ""
        ? Number(raw.payment_id)
        : null,
    payment_method: (raw.payment_method as Order["payment_method"]) || "cod",
    payment_status: (raw.payment_status as Order["payment_status"]) || "pending",
    payment_transaction_id: raw.payment_transaction_id
      ? String(raw.payment_transaction_id)
      : null,
    payment_proof_url: raw.payment_proof_url
      ? String(raw.payment_proof_url)
      : null,
    placed_at: String(raw.placed_at || new Date().toISOString()),
    estimated_delivery: raw.estimated_delivery
      ? String(raw.estimated_delivery)
      : undefined,
    items: itemsRaw.map((item, idx) => {
      const it = item as Record<string, unknown>;
      const mods = Array.isArray(it.modifiers) ? it.modifiers : [];
      return {
        id: num(it.id, idx),
        menu_item_id: num(it.menu_item_id ?? it.menu_item),
        item_name: String(it.item_name || ""),
        unit_price: num(it.unit_price),
        quantity: num(it.quantity, 1),
        total_price: num(it.total_price),
        notes: it.notes ? String(it.notes) : undefined,
        modifiers: mods.map((m, mi) => {
          const mod = m as Record<string, unknown>;
          return {
            id: num(mod.id, mi),
            modifier_name: String(mod.modifier_name || ""),
            price_adjustment: num(mod.price_adjustment),
          };
        }),
      };
    }),
    loyalty_points_awarded: num(raw.loyalty_points_awarded),
    rating: ratingRaw?.score
      ? { score: num(ratingRaw.score), comment: ratingRaw.comment }
      : null,
  };
}

function deriveCustomersFromOrders(orders: Order[]): CustomerRecord[] {
  const map = new Map<number, CustomerRecord & { itemCounts: Record<string, number> }>();

  for (const order of orders) {
    const id = order.customer?.id || 0;
    if (!id) continue;
    const existing = map.get(id) || {
      id,
      name: order.customer.name,
      email: order.customer.email,
      phone: order.customer.phone,
      orders_count: 0,
      lifetime_spend: 0,
      loyalty_points: 0,
      favorites_count: 0,
      favorite_item: "—",
      tier: "Member",
      last_order: "",
      address: order.delivery_address
        ? `${order.delivery_address.address_line_1}, ${order.delivery_address.city}`
        : "",
      itemCounts: {} as Record<string, number>,
    };

    if (order.status !== "cancelled") {
      existing.orders_count += 1;
      if (order.status === "delivered") {
        existing.lifetime_spend += order.total;
        existing.loyalty_points += order.loyalty_points_awarded || 0;
      }
    }
    for (const item of order.items || []) {
      existing.itemCounts[item.item_name] =
        (existing.itemCounts[item.item_name] || 0) + item.quantity;
    }
    if (
      !existing.last_order ||
      Date.parse(order.placed_at) > Date.parse(existing.last_order)
    ) {
      existing.last_order = order.placed_at;
    }
    map.set(id, existing);
  }

  return Array.from(map.values())
    .map((c) => {
      const top = Object.entries(c.itemCounts).sort((a, b) => b[1] - a[1])[0];
      const deliveredApprox = c.orders_count;
      const tier =
        deliveredApprox >= 20
          ? "VIP Gold"
          : deliveredApprox >= 10
            ? "Platinum"
            : deliveredApprox >= 3
              ? "Silver"
              : "Member";
      return {
        id: c.id,
        name: c.name,
        email: c.email,
        phone: c.phone,
        orders_count: c.orders_count,
        lifetime_spend: c.lifetime_spend,
        loyalty_points:
          c.loyalty_points || Math.floor(c.lifetime_spend / 100),
        favorites_count: c.favorites_count,
        favorite_item: top?.[0] || "—",
        tier,
        last_order: c.last_order
          ? new Date(c.last_order).toLocaleDateString()
          : "—",
        address: c.address,
      };
    })
    .sort((a, b) => b.lifetime_spend - a.lifetime_spend);
}

function mapCustomerFromApi(raw: Record<string, unknown>): CustomerRecord {
  return {
    id: num(raw.id),
    name: String(raw.name || ""),
    email: String(raw.email || ""),
    phone: String(raw.phone || ""),
    orders_count: num(raw.orders_count),
    lifetime_spend: num(raw.lifetime_spend),
    loyalty_points: num(raw.loyalty_points),
    favorites_count: num(raw.favorites_count),
    favorite_item: String(raw.favorite_item || "—"),
    tier: String(raw.tier || "Member"),
    last_order: raw.last_order
      ? new Date(String(raw.last_order)).toLocaleDateString()
      : "—",
    address: String(raw.address || ""),
  };
}

function mapRestaurantFromApi(raw: Record<string, unknown>): RestaurantSettings {
  const toPercent = (rawVal: unknown) => {
    const n = Number(rawVal ?? 0);
    return n > 0 && n < 1 ? n * 100 : n;
  };
  const tax_rate = toPercent(raw.tax_rate);
  const digital_tax_rate = toPercent(raw.digital_tax_rate ?? 0.08);
  return {
    id: Number(raw.id ?? 0),
    name: String(raw.name ?? ""),
    slug: String(raw.slug ?? ""),
    phone: String(raw.phone ?? ""),
    email: String(raw.email ?? ""),
    address: String(raw.address ?? ""),
    website: String(raw.website ?? ""),
    facebook_url: String(
      raw.facebook_url ||
        (String(raw.website ?? "").includes("facebook") ? raw.website : "") ||
        ""
    ),
    instagram_url: String(raw.instagram_url ?? ""),
    maps_url: String(raw.maps_url ?? ""),
    logo_url: String(raw.logo_url ?? ""),
    android_apk_url: String(raw.android_apk_url ?? ""),
    android_app_version: String(raw.android_app_version ?? ""),
    android_package_name: String(raw.android_package_name ?? ""),
    is_active: Boolean(
      raw.is_accepting_orders !== undefined
        ? raw.is_accepting_orders
        : raw.is_active
    ),
    delivery_fee: Number(raw.delivery_fee ?? 0),
    min_order_amount: Number(raw.min_order_amount ?? 0),
    delivery_radius_km: Number(raw.delivery_radius_km ?? 0),
    tax_rate,
    digital_tax_rate,
    estimated_prep_time_minutes: Number(
      raw.estimated_delivery_minutes ?? raw.estimated_prep_time_minutes ?? 0
    ),
    operating_hours: (() => {
      const hours =
        (raw.operating_hours as RestaurantSettings["operating_hours"]) || {};
      return Object.keys(hours).length > 0 ? hours : emptyRestaurant.operating_hours;
    })(),
  };
}

function computeAnalytics(
  orders: Order[],
  nowMs: number | null
): AnalyticsSummary {
  if (nowMs == null) {
    return { ...emptyAnalytics };
  }
  const startOfDay = new Date(nowMs);
  startOfDay.setHours(0, 0, 0, 0);
  const startMs = startOfDay.getTime();
  const todayOrders = orders.filter((o) => {
    const placed = Date.parse(o.placed_at);
    return (
      Number.isFinite(placed) &&
      placed >= startMs &&
      o.status !== "cancelled"
    );
  });
  const today_revenue = todayOrders.reduce((sum, o) => sum + o.total, 0);
  const today_orders_count = todayOrders.length;
  return {
    ...emptyAnalytics,
    today_revenue,
    today_orders_count,
    avg_ticket_size:
      today_orders_count > 0 ? Math.round(today_revenue / today_orders_count) : 0,
  };
}

export function RestaurantProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserSession | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [restaurant, setRestaurant] =
    useState<RestaurantSettings>(emptyRestaurant);
  const [orders, setOrders] = useState<Order[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [menuLoading, setMenuLoading] = useState(true);
  const [menuError, setMenuError] = useState<string | null>(null);
  const [customers, setCustomers] = useState<CustomerRecord[]>([]);
  const [selectedOrderId, setSelectedOrderId] = useState<number | null>(null);
  const [isSoundEnabled, setIsSoundEnabled] = useState(true);
  const [wsStatus, setWsStatus] = useState<
    "connected" | "connecting" | "offline"
  >("offline");
  const [activeFilterStatus, setActiveFilterStatus] = useState<string>("all");
  const [analyticsNow, setAnalyticsNow] = useState<number | null>(null);

  useEffect(() => {
    const id = window.setTimeout(() => setAnalyticsNow(Date.now()), 0);
    return () => window.clearTimeout(id);
  }, [orders]);

  const analytics = useMemo(
    () => computeAnalytics(orders, analyticsNow),
    [orders, analyticsNow]
  );

  const persistMenu = useCallback(
    async (nextCategories: Category[], nextItems: MenuItem[]) => {
      try {
        await saveMenuCatalog(nextCategories, nextItems);
        setMenuError(null);
      } catch (e) {
        const message =
          e instanceof Error ? e.message : "Failed to save menu";
        setMenuError(`${message}. Check that the API is reachable.`);
      }
    },
    []
  );

  const refreshMenu = useCallback(async () => {
    setMenuLoading(true);
    setMenuError(null);
    try {
      const catalog = await loadMenuCatalog();
      setCategories(catalog.categories ?? []);
      setMenuItems(catalog.menuItems ?? []);
    } catch (e) {
      const message =
        e instanceof Error ? e.message : "Failed to load menu";
      setMenuError(`${message}. Check that the API is reachable.`);
    } finally {
      setMenuLoading(false);
    }
  }, []);

  const refreshRestaurant = useCallback(async () => {
    setWsStatus("connecting");
    try {
      const session = loadUserSession();
      if (session?.isPlatformAdmin) {
        setRestaurant(emptyRestaurant);
        setWsStatus("connected");
        return;
      }
      const activeId = session?.activeRestaurantId;
      if (!activeId) {
        setRestaurant(emptyRestaurant);
        setWsStatus("offline");
        return;
      }
      const data = await api.getRestaurant(activeId);
      const row = Array.isArray(data)
        ? data[0]
        : Array.isArray(data?.results)
          ? data.results[0]
          : data;
      if (row) {
        const mapped = mapRestaurantFromApi(row as Record<string, unknown>);
        // Prefer membership branding if API row is sparse
        const membership = session.memberships.find(
          (m) => m.restaurant_id === activeId
        );
        if (membership) {
          if (!mapped.name) mapped.name = membership.name;
          if (!mapped.address) mapped.address = membership.address;
          if (!mapped.logo_url) mapped.logo_url = membership.logo_url;
          if (!mapped.slug) mapped.slug = membership.slug;
        }
        setRestaurant(mapped);
        setWsStatus("connected");
      } else {
        setWsStatus("offline");
      }
    } catch {
      setWsStatus("offline");
    }
  }, []);

  const refreshOrders = useCallback(async () => {
    const token =
      typeof window !== "undefined"
        ? localStorage.getItem("rg_access_token")
        : null;
    if (!token) {
      setOrders([]);
      return;
    }
    try {
      const data = await api.getOrders();
      const list = Array.isArray(data)
        ? data
        : Array.isArray(data?.results)
          ? data.results
          : [];
      const mapped = list.map((row: Record<string, unknown>) =>
        mapOrderFromApi(row)
      );
      setOrders((prev) => {
        if (
          isSoundEnabled &&
          prev.length > 0 &&
          mapped.some(
            (o: Order) =>
              !prev.some((p) => p.id === o.id) &&
              (o.status === "pending" || o.status === "confirmed")
          )
        ) {
          playRestaurantChime();
        }
        return mapped;
      });
    } catch {
      setOrders([]);
    }
  }, [isSoundEnabled]);

  const refreshCustomers = useCallback(async () => {
    const token =
      typeof window !== "undefined"
        ? localStorage.getItem("rg_access_token")
        : null;
    if (!token) {
      setCustomers([]);
      return;
    }
    try {
      const data = await api.getCustomerDirectory();
      const list = Array.isArray(data) ? data : [];
      if (list.length > 0) {
        setCustomers(
          list.map((row: Record<string, unknown>) => mapCustomerFromApi(row))
        );
        return;
      }
    } catch {
      /* fall through — derive from orders */
    }
  }, []);

  useEffect(() => {
    let cancelled = false;

    const hydrateAuth = async () => {
      const token = getAccessToken();
      const cached = loadUserSession();

      if (!token) {
        clearAuthStorage();
        if (!cancelled) {
          setUser(null);
          setAuthReady(true);
        }
        return;
      }

      if (cached) {
        setUser({ ...cached, token });
      }

      try {
        const me = await api.getMe();
        if (cancelled) return;
        const session = mapApiUserToSession(me, token);
        if (
          !session.isPlatformAdmin &&
          (!session.memberships.length || !session.activeRestaurantId)
        ) {
          clearAuthStorage();
          if (!cancelled) setUser(null);
        } else {
          setActiveRestaurantId(session.activeRestaurantId);
          setUser(session);
          saveUserSession(session);
        }
      } catch (err) {
        const message = err instanceof Error ? err.message : "";
        const networkFail =
          message.includes("Failed to fetch") ||
          message.includes("NetworkError") ||
          message.includes("Backend Offline");
        if (networkFail && cached) {
          // Keep last good session if API is temporarily unreachable
          if (!cancelled) setUser({ ...cached, token });
        } else {
          clearAuthStorage();
          if (!cancelled) setUser(null);
        }
      } finally {
        if (!cancelled) setAuthReady(true);
      }
    };

    void hydrateAuth();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!authReady || !user || user.isPlatformAdmin || !user.activeRestaurantId) {
      return;
    }
    const id = window.setTimeout(() => {
      void refreshMenu();
      void refreshRestaurant();
      try {
        localStorage.removeItem("rg_orders");
        localStorage.removeItem("rg_restaurant");
      } catch {
        /* ignore */
      }
    }, 0);
    return () => window.clearTimeout(id);
  }, [
    authReady,
    user,
    refreshMenu,
    refreshRestaurant,
  ]);

  useEffect(() => {
    if (!authReady || !user || user.isPlatformAdmin || !user.activeRestaurantId) {
      const id = window.setTimeout(() => {
        setOrders([]);
        setCustomers([]);
      }, 0);
      return () => window.clearTimeout(id);
    }
    const timeout = window.setTimeout(() => {
      void refreshOrders();
      void refreshCustomers();
    }, 0);
    const interval = window.setInterval(() => {
      void refreshOrders();
    }, 15_000);
    return () => {
      window.clearTimeout(timeout);
      window.clearInterval(interval);
    };
  }, [
    authReady,
    user,
    refreshOrders,
    refreshCustomers,
  ]);

  // Fallback directory from live orders if admin API is empty / unavailable
  const customersForUi = useMemo(
    () =>
      customers.length > 0 ? customers : deriveCustomersFromOrders(orders),
    [customers, orders]
  );

  const login = async (email: string, password: string) => {
    const tokens = await api.login(email, password);
    saveTokens(tokens.access, tokens.refresh);
    const me = await api.getMe();
    const session = mapApiUserToSession(me, tokens.access);
    if (
      !session.isPlatformAdmin &&
      (!session.memberships.length || !session.activeRestaurantId)
    ) {
      clearAuthStorage();
      throw new Error(
        "This account has no restaurant access. Ask the platform admin to invite you."
      );
    }
    saveUserSession(session);
    setActiveRestaurantId(session.activeRestaurantId);
    setUser(session);
    setAuthReady(true);
    return session;
  };

  const setActiveRestaurant = async (restaurantId: number) => {
    if (!user) return;
    const membership = user.memberships.find(
      (m) => m.restaurant_id === restaurantId
    );
    if (!membership) {
      throw new Error("No membership for that restaurant.");
    }
    const next: StoredUserSession = {
      ...user,
      activeRestaurantId: restaurantId,
      role:
        membership.role === "owner"
          ? "owner"
          : membership.role === "kitchen"
            ? "kitchen"
            : membership.role === "waiter"
              ? "waiter"
              : membership.role === "delivery"
                ? "staff"
                : membership.role === "admin"
                  ? "admin"
                  : "admin",
    };
    saveUserSession(next);
    setActiveRestaurantId(restaurantId);
    setUser(next);
    await Promise.all([
      refreshRestaurant(),
      refreshMenu(),
      refreshOrders(),
      refreshCustomers(),
    ]);
  };

  const logout = () => {
    clearAuthStorage();
    setUser(null);
    setOrders([]);
    setCustomers([]);
    setRestaurant(emptyRestaurant);
  };

  const playOrderBell = () => {
    if (isSoundEnabled) playRestaurantChime();
  };

  const toggleSound = () => setIsSoundEnabled((prev) => !prev);

  const updateRestaurantSettings = (settings: Partial<RestaurantSettings>) => {
    setRestaurant((prev) => {
      const updated = { ...prev, ...settings };
      if (updated.id) {
        void api
          .updateRestaurant(updated.id, {
            name: updated.name,
            phone: updated.phone,
            email: updated.email,
            address: updated.address,
            website: updated.website,
            facebook_url: updated.facebook_url,
            instagram_url: updated.instagram_url,
            maps_url: updated.maps_url,
            logo_url: updated.logo_url,
            delivery_fee: updated.delivery_fee,
            min_order_amount: updated.min_order_amount,
            delivery_radius_km: updated.delivery_radius_km,
            tax_rate: updated.tax_rate > 1 ? updated.tax_rate / 100 : updated.tax_rate,
            digital_tax_rate:
              updated.digital_tax_rate > 1
                ? updated.digital_tax_rate / 100
                : updated.digital_tax_rate,
            estimated_delivery_minutes: updated.estimated_prep_time_minutes,
            operating_hours: updated.operating_hours,
            is_accepting_orders: updated.is_active,
          })
          .catch(() => undefined);
      }
      return updated;
    });
  };

  const toggleRestaurantOnline = () => {
    setRestaurant((prev) => {
      const nextOpen = !prev.is_active;
      const updated = { ...prev, is_active: nextOpen };
      const key = prev.slug || prev.id;
      if (key) {
        void api
          .updateRestaurant(key, {
            is_accepting_orders: nextOpen,
            is_active: nextOpen,
          })
          .then(() => refreshRestaurant())
          .catch((err) => {
            console.warn("Failed to sync store status", err);
            // Revert optimistic UI if backend rejected the change
            setRestaurant((cur) => ({ ...cur, is_active: prev.is_active }));
          });
      }
      return updated;
    });
  };

  const updateOrderStatus = (orderId: number, newStatus: OrderStatus) => {
    setOrders((prev) =>
      prev.map((order) =>
        order.id === orderId ? { ...order, status: newStatus } : order
      )
    );
    void api
      .updateOrderStatus(orderId, newStatus)
      .then((updated) => {
        if (updated && typeof updated === "object") {
          const mapped = mapOrderFromApi(updated as Record<string, unknown>);
          setOrders((prev) =>
            prev.map((o) => (o.id === orderId ? mapped : o))
          );
        }
        if (newStatus === "delivered") {
          void refreshCustomers();
        }
      })
      .catch(() => undefined);
  };

  const confirmPaymentReceived = async (orderId: number) => {
    const order = orders.find((o) => o.id === orderId);
    const paymentId = order?.payment_id;
    if (!paymentId) {
      throw new Error("No payment record on this order.");
    }
    await api.confirmPayment(paymentId);
    setOrders((prev) =>
      prev.map((o) =>
        o.id === orderId
          ? { ...o, payment_status: "completed" as Order["payment_status"] }
          : o
      )
    );
    void refreshOrders();
  };

  const addMenuItem = (item: Omit<MenuItem, "id">) => {
    const newItem: MenuItem = { ...item, id: Date.now() };
    setMenuItems((prev) => {
      const nextItems = [newItem, ...prev];
      void persistMenu(categories, nextItems);
      return nextItems;
    });
  };

  const updateMenuItem = (id: number, itemUpdates: Partial<MenuItem>) => {
    setMenuItems((prev) => {
      const nextItems = prev.map((item) =>
        item.id === id ? { ...item, ...itemUpdates } : item
      );
      void persistMenu(categories, nextItems);
      return nextItems;
    });
  };

  const deleteMenuItem = (id: number) => {
    setMenuItems((prev) => {
      const nextItems = prev.filter((item) => item.id !== id);
      void persistMenu(categories, nextItems);
      return nextItems;
    });
  };

  const toggleItemAvailability = (id: number) => {
    const previous = menuItems.find((item) => item.id === id);
    setMenuItems((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, is_available: !item.is_available } : item
      )
    );
    void api
      .toggleMenuItemAvailability(id)
      .then((res) => {
        setMenuItems((prev) =>
          prev.map((item) =>
            item.id === id
              ? { ...item, is_available: Boolean(res.is_available) }
              : item
          )
        );
      })
      .catch(() => {
        if (previous) {
          setMenuItems((prev) =>
            prev.map((item) => (item.id === id ? previous : item))
          );
        }
      });
  };

  const addCategory = (cat: Omit<Category, "id">) => {
    const newCat: Category = { ...cat, id: Date.now(), items_count: 0 };
    setCategories((prev) => {
      const nextCategories = [...prev, newCat];
      void persistMenu(nextCategories, menuItems);
      return nextCategories;
    });
  };

  return (
    <RestaurantContext.Provider
      value={{
        user,
        authReady,
        login,
        logout,
        setActiveRestaurant,
        restaurant,
        updateRestaurantSettings,
        toggleRestaurantOnline,
        orders,
        refreshOrders,
        updateOrderStatus,
        confirmPaymentReceived,
        selectedOrderId,
        setSelectedOrderId,
        categories,
        menuItems,
        menuLoading,
        menuError,
        refreshMenu,
        addMenuItem,
        updateMenuItem,
        deleteMenuItem,
        toggleItemAvailability,
        addCategory,
        analytics,
        customers: customersForUi,
        isSoundEnabled,
        toggleSound,
        playOrderBell,
        wsStatus,
        activeFilterStatus,
        setActiveFilterStatus,
      }}
    >
      {children}
    </RestaurantContext.Provider>
  );
}

export function useRestaurant() {
  const context = useContext(RestaurantContext);
  if (!context) {
    throw new Error("useRestaurant must be used within a RestaurantProvider");
  }
  return context;
}
