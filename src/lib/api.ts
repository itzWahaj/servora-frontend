/**
 * REST API client configured to communicate with the Django REST Framework backend.
 */

import {
  getAccessToken,
  getActiveRestaurantId,
  getRefreshToken,
  saveTokens,
  clearAuthStorage,
} from "./auth";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "/api/proxy/api";

async function tryRefreshAccessToken(): Promise<string | null> {
  const refresh = getRefreshToken();
  if (!refresh) return null;
  try {
    const res = await fetch(`${API_BASE_URL}/auth/jwt/refresh/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refresh }),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { access?: string; refresh?: string };
    if (!data.access) return null;
    saveTokens(data.access, data.refresh);
    return data.access;
  } catch {
    return null;
  }
}

function authHeaders(
  token: string,
  extra?: Record<string, string>,
  restaurantId?: number | null
): Record<string, string> {
  const rid =
    restaurantId !== undefined ? restaurantId : getActiveRestaurantId();
  return {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(rid ? { "X-Restaurant-Id": String(rid) } : {}),
    ...extra,
  };
}

export async function fetchWithAuth(endpoint: string, options: RequestInit = {}) {
  let token = getAccessToken() || "";

  const headers: Record<string, string> = {
    ...authHeaders(token),
    ...(options.headers as Record<string, string> | undefined),
  };

  try {
    let res = await fetch(`${API_BASE_URL}${endpoint}`, {
      ...options,
      headers,
    });

    if (res.status === 401 && typeof window !== "undefined") {
      const next = await tryRefreshAccessToken();
      if (next) {
        headers.Authorization = `Bearer ${next}`;
        res = await fetch(`${API_BASE_URL}${endpoint}`, {
          ...options,
          headers,
        });
      } else {
        clearAuthStorage();
      }
    }

    if (!res.ok) {
      let detail = res.statusText;
      try {
        const body = await res.json();
        detail =
          body?.detail ||
          body?.non_field_errors?.[0] ||
          (typeof body === "object" ? JSON.stringify(body) : detail);
      } catch {
        /* ignore */
      }
      throw new Error(detail || `API error: ${res.status}`);
    }

    if (res.status === 204) return null;
    return await res.json();
  } catch (error) {
    console.warn(`[Backend Offline/Unreachable]: ${endpoint}`, error);
    throw error;
  }
}

export const api = {
  login: async (email: string, password: string) => {
    const res = await fetch(`${API_BASE_URL}/auth/jwt/create/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });
    if (!res.ok) {
      let detail = "Invalid email or password";
      try {
        const body = await res.json();
        detail = body?.detail || body?.non_field_errors?.[0] || detail;
      } catch {
        /* ignore */
      }
      throw new Error(detail);
    }
    return (await res.json()) as { access: string; refresh: string };
  },

  /** Tenant-aware profile: memberships + platform flag */
  getMe: async () => {
    return fetchWithAuth("/accounts/me/");
  },

  getProfile: async () => {
    return fetchWithAuth("/accounts/profile/me/");
  },

  getRestaurant: async (id?: number) => {
    const rid = id ?? getActiveRestaurantId();
    if (rid) {
      return fetchWithAuth(`/restaurant/${rid}/`);
    }
    return fetchWithAuth("/restaurant/?mine=1");
  },

  updateRestaurant: async (
    idOrSlug: number | string,
    data: Record<string, unknown>
  ) => {
    return fetchWithAuth(`/restaurant/${idOrSlug}/`, {
      method: "PATCH",
      body: JSON.stringify(data),
    });
  },

  listPlatformRestaurants: async () => {
    return fetchWithAuth("/platform/restaurants/");
  },

  createPlatformRestaurant: async (data: {
    name: string;
    slug?: string;
    phone?: string;
    email?: string;
    address?: string;
    description?: string;
    owner_email: string;
    owner_password: string;
    owner_full_name?: string;
  }) => {
    return fetchWithAuth("/platform/restaurants/", {
      method: "POST",
      body: JSON.stringify(data),
    });
  },

  getCategories: async () => {
    return fetchWithAuth("/menu/categories/");
  },

  getFullMenu: async () => {
    return fetchWithAuth("/menu/categories/full_menu/");
  },

  getMenuItems: async () => {
    return fetchWithAuth("/menu/items/");
  },

  updateMenuItem: async (id: number, data: Record<string, unknown>) => {
    return fetchWithAuth(`/menu/items/${id}/`, {
      method: "PATCH",
      body: JSON.stringify(data),
    });
  },

  uploadImage: async (file: File, folder: "menu" | "categories" = "menu") => {
    const token = getAccessToken() || "";
    const rid = getActiveRestaurantId();
    const form = new FormData();
    form.append("file", file);
    form.append("folder", folder);

    const headers: Record<string, string> = {};
    if (token) headers.Authorization = `Bearer ${token}`;
    if (rid) headers["X-Restaurant-Id"] = String(rid);

    const res = await fetch(`${API_BASE_URL}/menu/upload/`, {
      method: "POST",
      headers,
      body: form,
    });

    if (!res.ok) {
      let detail = `Upload failed (${res.status})`;
      try {
        const body = await res.json();
        detail = body?.detail || detail;
      } catch {
        /* ignore */
      }
      throw new Error(detail);
    }

    return (await res.json()) as { url: string; path?: string };
  },

  getOrders: async () => {
    return fetchWithAuth("/orders/");
  },

  getActiveOrders: async () => {
    return fetchWithAuth("/orders/active/");
  },

  updateOrderStatus: async (orderId: number, status: string) => {
    return fetchWithAuth(`/orders/${orderId}/update_status/`, {
      method: "PATCH",
      body: JSON.stringify({ status }),
    });
  },

  getCustomerDirectory: async () => {
    return fetchWithAuth("/accounts/profile/directory/");
  },
};
