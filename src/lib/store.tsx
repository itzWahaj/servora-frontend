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
  type StoredUserSession,
} from "./auth";

export type UserSession = StoredUserSession;

interface RestaurantContextType {
  user: UserSession | null;
  authReady: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;

  restaurant: RestaurantSettings;
  updateRestaurantSettings: (settings: Partial<RestaurantSettings>) => void;
  toggleRestaurantOnline: () => void;

  orders: Order[];
  updateOrderStatus: (orderId: number, newStatus: OrderStatus) => void;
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
  const [customers] = useState<CustomerRecord[]>([]);
  const [selectedOrderId, setSelectedOrderId] = useState<number | null>(null);
  const [isSoundEnabled, setIsSoundEnabled] = useState(true);
  const [wsStatus, setWsStatus] = useState<
    "connected" | "connecting" | "offline"
  >("offline");
  const [activeFilterStatus, setActiveFilterStatus] = useState<string>("all");
  const [analyticsNow, setAnalyticsNow] = useState<number | null>(null);

  useEffect(() => {
    setAnalyticsNow(Date.now());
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
        setMenuError(`${message}. Check that Django is running on :8000.`);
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
      setMenuError(`${message}. Check that Django is running on :8000.`);
    } finally {
      setMenuLoading(false);
    }
  }, []);

  const refreshRestaurant = useCallback(async () => {
    setWsStatus("connecting");
    try {
      const data = await api.getRestaurant();
      const list = Array.isArray(data)
        ? data
        : Array.isArray(data?.results)
          ? data.results
          : data
            ? [data]
            : [];
      if (list.length > 0) {
        setRestaurant(mapRestaurantFromApi(list[0] as Record<string, unknown>));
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
      setOrders(list as Order[]);
    } catch {
      setOrders([]);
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
        setUser(session);
        saveUserSession(session);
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
    if (!authReady) return;
    void refreshMenu();
    void refreshRestaurant();
    try {
      localStorage.removeItem("rg_orders");
      localStorage.removeItem("rg_restaurant");
    } catch {
      /* ignore */
    }
  }, [authReady, refreshMenu, refreshRestaurant]);

  useEffect(() => {
    if (!authReady || !user) {
      setOrders([]);
      return;
    }
    void refreshOrders();
  }, [authReady, user, refreshOrders]);

  const login = async (email: string, password: string) => {
    const tokens = await api.login(email, password);
    saveTokens(tokens.access, tokens.refresh);
    const me = await api.getMe();
    const session = mapApiUserToSession(me, tokens.access);
    saveUserSession(session);
    setUser(session);
    setAuthReady(true);
  };

  const logout = () => {
    clearAuthStorage();
    setUser(null);
    setOrders([]);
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
            phone: updated.phone,
            email: updated.email,
            address: updated.address,
            website: updated.website,
            facebook_url: updated.facebook_url,
            instagram_url: updated.instagram_url,
            maps_url: updated.maps_url,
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
    void api.updateOrderStatus(orderId, newStatus).catch(() => undefined);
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
    setMenuItems((prev) => {
      const nextItems = prev.map((item) =>
        item.id === id ? { ...item, is_available: !item.is_available } : item
      );
      void persistMenu(categories, nextItems);
      return nextItems;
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
        restaurant,
        updateRestaurantSettings,
        toggleRestaurantOnline,
        orders,
        updateOrderStatus,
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
        customers,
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
