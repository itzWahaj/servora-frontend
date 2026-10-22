export type StoredUserSession = {
  id: number;
  email: string;
  name: string;
  role: "admin" | "kitchen" | "staff";
  token?: string;
};

export const ACCESS_TOKEN_KEY = "rg_access_token";
export const REFRESH_TOKEN_KEY = "rg_refresh_token";
export const USER_SESSION_KEY = "rg_user";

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
}

export function saveUserSession(user: StoredUserSession) {
  localStorage.setItem(USER_SESSION_KEY, JSON.stringify(user));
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

type ApiUser = {
  id: number;
  email: string;
  role?: string;
  staff_profile?: { full_name?: string; staff_role?: string } | null;
  customer_profile?: { full_name?: string } | null;
};

export function mapApiUserToSession(
  data: ApiUser,
  token?: string,
): StoredUserSession {
  const staffName = data.staff_profile?.full_name;
  const customerName = data.customer_profile?.full_name;
  const name =
    staffName || customerName || data.email.split("@")[0] || "Staff";

  const apiRole = (
    data.staff_profile?.staff_role ||
    data.role ||
    "admin"
  ).toLowerCase();
  let role: StoredUserSession["role"] = "admin";
  if (apiRole === "kitchen") role = "kitchen";
  else if (apiRole === "staff" || apiRole === "delivery") role = "staff";
  else if (apiRole === "admin") role = "admin";

  return {
    id: data.id,
    email: data.email,
    name,
    role,
    token,
  };
}
