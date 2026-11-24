export type MembershipRole =
  | "owner"
  | "admin"
  | "kitchen"
  | "waiter"
  | "delivery"
  | "customer";

export type RestaurantMembership = {
  restaurant_id: number;
  slug: string;
  name: string;
  role: MembershipRole | string;
  logo_url: string;
  address: string;
  is_accepting_orders: boolean;
  is_active: boolean;
};

export type StoredUserSession = {
  id: number;
  email: string;
  name: string;
  /** UI role derived from active membership or platform_admin */
  role: "platform_admin" | "owner" | "admin" | "kitchen" | "waiter" | "staff";
  isPlatformAdmin: boolean;
  memberships: RestaurantMembership[];
  activeRestaurantId: number | null;
  token?: string;
};

export const ACCESS_TOKEN_KEY = "rg_access_token";
export const REFRESH_TOKEN_KEY = "rg_refresh_token";
export const USER_SESSION_KEY = "rg_user";
export const ACTIVE_RESTAURANT_KEY = "rg_active_restaurant_id";

export function getAccessToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(ACCESS_TOKEN_KEY);
}

export function getRefreshToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(REFRESH_TOKEN_KEY);
}

export function saveTokens(access: string, refresh?: string) {
  localStorage.setItem(ACCESS_TOKEN_KEY, access);
  if (refresh) localStorage.setItem(REFRESH_TOKEN_KEY, refresh);
}

export function clearAuthStorage() {
  localStorage.removeItem(ACCESS_TOKEN_KEY);
  localStorage.removeItem(REFRESH_TOKEN_KEY);
  localStorage.removeItem(USER_SESSION_KEY);
  localStorage.removeItem(ACTIVE_RESTAURANT_KEY);
}

export function saveUserSession(user: StoredUserSession) {
  localStorage.setItem(USER_SESSION_KEY, JSON.stringify(user));
  if (user.activeRestaurantId != null) {
    localStorage.setItem(
      ACTIVE_RESTAURANT_KEY,
      String(user.activeRestaurantId)
    );
  } else {
    localStorage.removeItem(ACTIVE_RESTAURANT_KEY);
  }
}

export function loadUserSession(): StoredUserSession | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(USER_SESSION_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as StoredUserSession;
  } catch {
    return null;
  }
}

export function getActiveRestaurantId(): number | null {
  if (typeof window === "undefined") return null;
  const fromSession = loadUserSession()?.activeRestaurantId;
  if (fromSession != null) return fromSession;
  const raw = localStorage.getItem(ACTIVE_RESTAURANT_KEY);
  if (!raw) return null;
  const n = Number(raw);
  return Number.isFinite(n) ? n : null;
}

export function setActiveRestaurantId(id: number | null) {
  if (typeof window === "undefined") return;
  if (id == null) {
    localStorage.removeItem(ACTIVE_RESTAURANT_KEY);
    return;
  }
  localStorage.setItem(ACTIVE_RESTAURANT_KEY, String(id));
}

type ApiMembership = Partial<RestaurantMembership> & {
  restaurant_id?: number;
};

type ApiUser = {
  id: number;
  email: string;
  role?: string;
  is_platform_admin?: boolean;
  memberships?: ApiMembership[];
  active_restaurant?: ApiMembership | null;
  staff_profile?: { full_name?: string; staff_role?: string } | null;
  customer_profile?: { full_name?: string } | null;
};

const STAFF_MEMBERSHIP_ROLES = new Set([
  "owner",
  "admin",
  "kitchen",
  "waiter",
  "delivery",
]);

function mapMembership(raw: ApiMembership): RestaurantMembership | null {
  const restaurant_id = Number(raw.restaurant_id);
  if (!Number.isFinite(restaurant_id) || restaurant_id <= 0) return null;
  return {
    restaurant_id,
    slug: String(raw.slug || ""),
    name: String(raw.name || ""),
    role: String(raw.role || "customer"),
    logo_url: String(raw.logo_url || ""),
    address: String(raw.address || ""),
    is_accepting_orders: Boolean(raw.is_accepting_orders),
    is_active: raw.is_active !== false,
  };
}

function uiRoleFromMembership(
  membershipRole: string | undefined,
  fallbackStaffRole?: string
): StoredUserSession["role"] {
  const r = (membershipRole || fallbackStaffRole || "admin").toLowerCase();
  if (r === "owner") return "owner";
  if (r === "kitchen") return "kitchen";
  if (r === "waiter") return "waiter";
  if (r === "delivery" || r === "staff") return "staff";
  if (r === "admin") return "admin";
  return "admin";
}

export function mapApiUserToSession(
  data: ApiUser,
  token?: string,
  preferredRestaurantId?: number | null
): StoredUserSession {
  const staffName = data.staff_profile?.full_name;
  const customerName = data.customer_profile?.full_name;
  const name =
    staffName || customerName || data.email.split("@")[0] || "Staff";

  const isPlatformAdmin =
    Boolean(data.is_platform_admin) || data.role === "platform_admin";

  const memberships = (data.memberships || [])
    .map(mapMembership)
    .filter((m): m is RestaurantMembership => m != null);

  const staffMemberships = memberships.filter((m) =>
    STAFF_MEMBERSHIP_ROLES.has(String(m.role).toLowerCase())
  );

  let activeRestaurantId: number | null = null;
  if (!isPlatformAdmin && staffMemberships.length > 0) {
    const preferred =
      preferredRestaurantId ??
      (typeof window !== "undefined"
        ? Number(localStorage.getItem(ACTIVE_RESTAURANT_KEY) || 0) || null
        : null);
    const match = preferred
      ? staffMemberships.find((m) => m.restaurant_id === preferred)
      : null;
    activeRestaurantId =
      match?.restaurant_id ??
      (data.active_restaurant
        ? Number(data.active_restaurant.restaurant_id) || null
        : null) ??
      staffMemberships[0].restaurant_id;
  }

  const activeMembership = staffMemberships.find(
    (m) => m.restaurant_id === activeRestaurantId
  );

  return {
    id: data.id,
    email: data.email,
    name,
    role: isPlatformAdmin
      ? "platform_admin"
      : uiRoleFromMembership(
          activeMembership?.role,
          data.staff_profile?.staff_role
        ),
    isPlatformAdmin,
    memberships: staffMemberships,
    activeRestaurantId,
    token,
  };
}

export function postLoginPath(session: StoredUserSession): string {
  if (session.isPlatformAdmin) return "/platform";
  if (!session.activeRestaurantId) return "/login";
  if (session.role === "waiter") return "/dashboard/waiter";
  if (session.role === "kitchen" || session.role === "staff") {
    return "/dashboard/kitchen";
  }
  return "/dashboard";
}
