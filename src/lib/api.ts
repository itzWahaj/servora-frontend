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

export type UploadProgress = {
  loaded: number;
  total: number;
  percent: number;
  bytesPerSecond: number;
  etaSeconds: number | null;
  phase: "uploading" | "processing";
};

function xhrFormUpload<T = unknown>(
  url: string,
  form: FormData,
  token: string,
  onProgress?: (progress: UploadProgress) => void
): Promise<T> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    const startedAt = performance.now();
    let lastLoaded = 0;
    let lastAt = startedAt;
    let speedEma = 0;

    xhr.open("POST", url);
    if (token) xhr.setRequestHeader("Authorization", `Bearer ${token}`);

    xhr.upload.onprogress = (event) => {
      if (!onProgress || !event.lengthComputable || event.total <= 0) return;
      const now = performance.now();
      const dt = Math.max((now - lastAt) / 1000, 0.05);
      const instant = (event.loaded - lastLoaded) / dt;
      speedEma = speedEma <= 0 ? instant : speedEma * 0.7 + instant * 0.3;
      lastLoaded = event.loaded;
      lastAt = now;

      const percent = Math.min(100, Math.round((event.loaded / event.total) * 100));
      const remaining = Math.max(event.total - event.loaded, 0);
      const etaSeconds =
        speedEma > 500 ? remaining / speedEma : percent >= 99 ? 0 : null;

      onProgress({
        loaded: event.loaded,
        total: event.total,
        percent,
        bytesPerSecond: speedEma,
        etaSeconds,
        phase: percent >= 100 ? "processing" : "uploading",
      });
    };

    xhr.upload.onload = () => {
      onProgress?.({
        loaded: lastLoaded || 1,
        total: lastLoaded || 1,
        percent: 100,
        bytesPerSecond: speedEma,
        etaSeconds: 0,
        phase: "processing",
      });
    };

    xhr.onload = () => {
      const status = xhr.status;
      let body: unknown = null;
      try {
        body = xhr.responseText ? JSON.parse(xhr.responseText) : null;
      } catch {
        body = null;
      }
      if (status >= 200 && status < 300) {
        if (!body || typeof body !== "object") {
          reject(
            new Error(
              "Upload finished but the server returned an empty response. Refresh the page — if the APK URL is still blank, the file may be too large for the admin proxy."
            )
          );
          return;
        }
        resolve(body as T);
        return;
      }
      if (status === 413) {
        reject(
          new Error(
            "APK is too large for the admin upload proxy. Use a smaller build or host the file and paste the URL."
          )
        );
        return;
      }
      const detail =
        (body as { detail?: string } | null)?.detail ||
        `Upload failed (${status})`;
      reject(new Error(detail));
    };

    xhr.onerror = () => reject(new Error("Network error during upload"));
    xhr.onabort = () => reject(new Error("Upload cancelled"));
    xhr.send(form);
  });
}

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

/** ~3MB chunks stay under the Vercel serverless body limit. */
const APK_CHUNK_BYTES = 3 * 1024 * 1024;

async function xhrFormUploadAuth(
  url: string,
  form: FormData,
  onProgress?: (progress: UploadProgress) => void
) {
  const token = getAccessToken() || "";
  try {
    return await xhrFormUpload(url, form, token, onProgress);
  } catch (err) {
    if (err instanceof Error && /upload failed \(401\)/i.test(err.message)) {
      const next = await tryRefreshAccessToken();
      if (next) {
        return await xhrFormUpload(url, form, next, onProgress);
      }
      clearAuthStorage();
    }
    throw err;
  }
}

async function uploadAndroidApkChunked(
  id: number | string,
  file: File,
  opts: {
    version?: string;
    package_name?: string;
    onProgress?: (progress: UploadProgress) => void;
  }
) {
  const total = file.size;
  const maxBytes = 512 * 1024 * 1024;
  if (total > maxBytes) {
    throw new Error("APK must be 512 MB or smaller.");
  }
  const totalChunks = Math.max(1, Math.ceil(total / APK_CHUNK_BYTES));
  const uploadId =
    typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID()
      : `apk-${Date.now()}-${Math.random().toString(16).slice(2)}`;

  let uploadedBytes = 0;
  const startedAt = performance.now();

  for (let i = 0; i < totalChunks; i++) {
    const start = i * APK_CHUNK_BYTES;
    const end = Math.min(start + APK_CHUNK_BYTES, total);
    const blob = file.slice(start, end);
    const form = new FormData();
    form.append("upload_id", uploadId);
    form.append("chunk_index", String(i));
    form.append("total_chunks", String(totalChunks));
    form.append("total_size", String(total));
    form.append("filename", file.name || "app.apk");
    form.append("chunk", blob, `part-${i}.bin`);

    const chunkUrl = `${API_BASE_URL}/platform/restaurants/${id}/android-apk-chunk/`;
    await xhrFormUploadAuth(chunkUrl, form, (p) => {
      const loaded = uploadedBytes + p.loaded;
      const elapsed = Math.max((performance.now() - startedAt) / 1000, 0.05);
      const bps = loaded / elapsed;
      const remaining = Math.max(total - loaded, 0);
      opts.onProgress?.({
        loaded: Math.min(loaded, total),
        total,
        percent: Math.min(99, Math.round((loaded / total) * 100)),
        bytesPerSecond: bps,
        etaSeconds: bps > 500 ? remaining / bps : null,
        phase: "uploading",
      });
    });
    uploadedBytes = end;
  }

  opts.onProgress?.({
    loaded: total,
    total,
    percent: 100,
    bytesPerSecond: total / Math.max((performance.now() - startedAt) / 1000, 0.05),
    etaSeconds: 0,
    phase: "processing",
  });

  const completeBody: Record<string, string> = { upload_id: uploadId };
  if (opts.version) completeBody.version = opts.version;
  if (opts.package_name) completeBody.package_name = opts.package_name;

  return fetchWithAuth(`/platform/restaurants/${id}/android-apk-complete/`, {
    method: "POST",
    body: JSON.stringify(completeBody),
  });
}

export async function fetchWithAuth(endpoint: string, options: RequestInit = {}) {
  const token = getAccessToken() || "";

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

  getRestaurantPaymentSettings: async (idOrSlug: number | string) => {
    return fetchWithAuth(`/restaurant/${idOrSlug}/payment-settings/`);
  },

  updateRestaurantPaymentSettings: async (
    idOrSlug: number | string,
    data: Record<string, unknown>
  ) => {
    return fetchWithAuth(`/restaurant/${idOrSlug}/payment-settings/`, {
      method: "PATCH",
      body: JSON.stringify(data),
    });
  },

  getPlatformRestaurantPaymentSettings: async (id: number | string) => {
    return fetchWithAuth(`/platform/restaurants/${id}/payment-settings/`);
  },

  updatePlatformRestaurantPaymentSettings: async (
    id: number | string,
    data: Record<string, unknown>
  ) => {
    return fetchWithAuth(`/platform/restaurants/${id}/payment-settings/`, {
      method: "PATCH",
      body: JSON.stringify(data),
    });
  },

  getPlatformOverview: async () => {
    return fetchWithAuth("/platform/overview/");
  },

  getPlatformAudit: async (params?: {
    action?: string;
    restaurant?: number | string;
    limit?: number;
  }) => {
    const qs = new URLSearchParams();
    if (params?.action) qs.set("action", params.action);
    if (params?.restaurant != null) qs.set("restaurant", String(params.restaurant));
    if (params?.limit) qs.set("limit", String(params.limit));
    const suffix = qs.toString() ? `?${qs.toString()}` : "";
    return fetchWithAuth(`/platform/audit/${suffix}`);
  },

  listPlatformRestaurants: async (params?: { q?: string; status?: string }) => {
    const qs = new URLSearchParams();
    if (params?.q) qs.set("q", params.q);
    if (params?.status) qs.set("status", params.status);
    const suffix = qs.toString() ? `?${qs.toString()}` : "";
    return fetchWithAuth(`/platform/restaurants/${suffix}`);
  },

  getPlatformRestaurant: async (id: number | string) => {
    return fetchWithAuth(`/platform/restaurants/${id}/`);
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

  updatePlatformRestaurant: async (
    id: number | string,
    data: Record<string, unknown>
  ) => {
    return fetchWithAuth(`/platform/restaurants/${id}/`, {
      method: "PATCH",
      body: JSON.stringify(data),
    });
  },

  /** Upload APK file or set URL/version/package for a platform-managed tenant */
  uploadPlatformRestaurantLogo: async (
    id: number | string,
    payload: { file: File } | { logo_url: string }
  ) => {
    if ("file" in payload && payload.file) {
      const token = getAccessToken() || "";
      const form = new FormData();
      form.append("file", payload.file);
      const headers: Record<string, string> = {};
      if (token) headers.Authorization = `Bearer ${token}`;
      const res = await fetch(
        `${API_BASE_URL}/platform/restaurants/${id}/logo/`,
        { method: "POST", headers, body: form }
      );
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
      return await res.json();
    }
    return fetchWithAuth(`/platform/restaurants/${id}/logo/`, {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  uploadPlatformAndroidApk: async (
    id: number | string,
    payload:
      | {
          file: File;
          version?: string;
          package_name?: string;
          onProgress?: (progress: UploadProgress) => void;
        }
      | {
          apk_url?: string;
          android_app_version?: string;
          android_package_name?: string;
        }
  ) => {
    if ("file" in payload && payload.file) {
      const onProgress =
        "onProgress" in payload ? payload.onProgress : undefined;
      // Always chunk — Vercel proxy rejects ~4.5MB+ single bodies (100MB APKs).
      return uploadAndroidApkChunked(id, payload.file, {
        version: payload.version,
        package_name: payload.package_name,
        onProgress,
      });
    }
    return fetchWithAuth(`/platform/restaurants/${id}/android-apk/`, {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  disablePlatformRestaurant: async (id: number | string) => {
    return fetchWithAuth(`/platform/restaurants/${id}/disable/`, {
      method: "POST",
      body: JSON.stringify({}),
    });
  },

  enablePlatformRestaurant: async (id: number | string) => {
    return fetchWithAuth(`/platform/restaurants/${id}/enable/`, {
      method: "POST",
      body: JSON.stringify({}),
    });
  },

  pausePlatformRestaurantOrders: async (id: number | string) => {
    return fetchWithAuth(`/platform/restaurants/${id}/pause-orders/`, {
      method: "POST",
      body: JSON.stringify({}),
    });
  },

  resumePlatformRestaurantOrders: async (id: number | string) => {
    return fetchWithAuth(`/platform/restaurants/${id}/resume-orders/`, {
      method: "POST",
      body: JSON.stringify({}),
    });
  },

  assignPlatformRestaurantOwner: async (
    id: number | string,
    data: {
      owner_email: string;
      owner_password?: string;
      owner_full_name?: string;
      replace_existing?: boolean;
    }
  ) => {
    return fetchWithAuth(`/platform/restaurants/${id}/owners/`, {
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

  toggleMenuItemAvailability: async (id: number) => {
    return fetchWithAuth(`/menu/items/${id}/toggle_availability/`, {
      method: "POST",
      body: JSON.stringify({}),
    }) as Promise<{ is_available: boolean }>;
  },

  uploadImage: async (
    file: File,
    folder: "menu" | "categories" | "logos" = "menu"
  ) => {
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

  confirmPayment: async (paymentId: number, note?: string) => {
    return fetchWithAuth(`/payments/${paymentId}/confirm/`, {
      method: "POST",
      body: JSON.stringify(note ? { note } : {}),
    });
  },

  getCustomerDirectory: async () => {
    return fetchWithAuth("/accounts/profile/directory/");
  },

  listStaff: async () => {
    return fetchWithAuth("/restaurant/memberships/");
  },

  inviteStaff: async (data: {
    email: string;
    password?: string;
    full_name?: string;
    role: string;
  }) => {
    return fetchWithAuth("/restaurant/memberships/", {
      method: "POST",
      body: JSON.stringify(data),
    });
  },

  updateStaffMembership: async (
    id: number,
    data: { role?: string; is_active?: boolean }
  ) => {
    return fetchWithAuth(`/restaurant/memberships/${id}/`, {
      method: "PATCH",
      body: JSON.stringify(data),
    });
  },

  deactivateStaff: async (id: number) => {
    return fetchWithAuth(`/restaurant/memberships/${id}/`, {
      method: "DELETE",
    });
  },

  listTables: async () => {
    return fetchWithAuth("/restaurant/tables/");
  },

  createTable: async (data: {
    label: string;
    is_active?: boolean;
    sort_order?: number;
  }) => {
    return fetchWithAuth("/restaurant/tables/", {
      method: "POST",
      body: JSON.stringify(data),
    });
  },

  updateTable: async (
    id: number,
    data: { label?: string; is_active?: boolean; sort_order?: number }
  ) => {
    return fetchWithAuth(`/restaurant/tables/${id}/`, {
      method: "PATCH",
      body: JSON.stringify(data),
    });
  },

  deleteTable: async (id: number) => {
    return fetchWithAuth(`/restaurant/tables/${id}/`, {
      method: "DELETE",
    });
  },

  listVouchers: async () => {
    return fetchWithAuth("/restaurant/vouchers/");
  },

  createVoucher: async (data: {
    code: string;
    description?: string;
    discount_type: "fixed" | "percent";
    discount_value: number;
    max_discount?: number | null;
    min_subtotal?: number;
    max_uses?: number | null;
    is_active?: boolean;
    allow_guests?: boolean;
    allow_customers?: boolean;
    valid_from?: string | null;
    valid_until?: string | null;
  }) => {
    return fetchWithAuth("/restaurant/vouchers/", {
      method: "POST",
      body: JSON.stringify(data),
    });
  },

  updateVoucher: async (
    id: number,
    data: {
      code?: string;
      description?: string;
      discount_type?: "fixed" | "percent";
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
  ) => {
    return fetchWithAuth(`/restaurant/vouchers/${id}/`, {
      method: "PATCH",
      body: JSON.stringify(data),
    });
  },

  deleteVoucher: async (id: number) => {
    return fetchWithAuth(`/restaurant/vouchers/${id}/`, {
      method: "DELETE",
    });
  },

  listLoyaltyRewards: async () => {
    return fetchWithAuth("/restaurant/rewards/");
  },

  createLoyaltyReward: async (data: {
    title: string;
    description?: string;
    points_cost: number;
    image_url?: string;
    is_active?: boolean;
    sort_order?: number;
    menu_item_id?: number | null;
  }) => {
    return fetchWithAuth("/restaurant/rewards/", {
      method: "POST",
      body: JSON.stringify(data),
    });
  },

  updateLoyaltyReward: async (
    id: number,
    data: {
      title?: string;
      description?: string;
      points_cost?: number;
      image_url?: string;
      is_active?: boolean;
      sort_order?: number;
      menu_item_id?: number | null;
    }
  ) => {
    return fetchWithAuth(`/restaurant/rewards/${id}/`, {
      method: "PATCH",
      body: JSON.stringify(data),
    });
  },

  deleteLoyaltyReward: async (id: number) => {
    return fetchWithAuth(`/restaurant/rewards/${id}/`, {
      method: "DELETE",
    });
  },

  listMyWaiterOrders: async () => {
    return fetchWithAuth("/orders/waiter/");
  },

  placeWaiterOrder: async (data: {
    table_id?: number | null;
    guest_name?: string;
    special_instructions?: string;
    payment_method?: string;
    settle_now?: boolean;
    items: Array<{
      menu_item_id: number;
      quantity: number;
      notes?: string;
      modifiers?: Array<{ modifier_id: number }>;
    }>;
  }) => {
    return fetchWithAuth("/orders/waiter/", {
      method: "POST",
      body: JSON.stringify(data),
    });
  },

  updateWaiterPayment: async (orderId: number, payment_method: string) => {
    return fetchWithAuth(`/orders/waiter/${orderId}/payment/`, {
      method: "PATCH",
      body: JSON.stringify({ payment_method }),
    });
  },

  listPlatformUsers: async (params?: {
    q?: string;
    role?: string;
    restaurant?: number | string;
    scope?: string;
    limit?: number;
  }) => {
    const qs = new URLSearchParams();
    if (params?.q) qs.set("q", params.q);
    if (params?.role) qs.set("role", params.role);
    if (params?.restaurant != null) qs.set("restaurant", String(params.restaurant));
    if (params?.scope) qs.set("scope", params.scope);
    if (params?.limit) qs.set("limit", String(params.limit));
    const suffix = qs.toString() ? `?${qs.toString()}` : "";
    return fetchWithAuth(`/platform/users/${suffix}`);
  },

  invitePlatformUser: async (data: {
    email: string;
    password?: string;
    full_name?: string;
    restaurant_id: number;
    membership_role: string;
  }) => {
    return fetchWithAuth("/platform/users/", {
      method: "POST",
      body: JSON.stringify(data),
    });
  },

  updatePlatformUser: async (
    id: number,
    data: { is_active?: boolean; password?: string; full_name?: string }
  ) => {
    return fetchWithAuth(`/platform/users/${id}/`, {
      method: "PATCH",
      body: JSON.stringify(data),
    });
  },

  updatePlatformMembership: async (
    id: number,
    data: { role?: string; is_active?: boolean }
  ) => {
    return fetchWithAuth(`/platform/memberships/${id}/`, {
      method: "PATCH",
      body: JSON.stringify(data),
    });
  },
};
