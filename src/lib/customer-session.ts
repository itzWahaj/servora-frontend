/** Customer JWT — must not collide with staff `rg_access_token`. */

const ACCESS_KEY = "fl_customer_access";
const REFRESH_KEY = "fl_customer_refresh";

export function getCustomerAccessToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(ACCESS_KEY);
}

export function getCustomerRefreshToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(REFRESH_KEY);
}

export function saveCustomerTokens(access: string, refresh: string) {
  localStorage.setItem(ACCESS_KEY, access);
  localStorage.setItem(REFRESH_KEY, refresh);
}

export function clearCustomerTokens() {
  localStorage.removeItem(ACCESS_KEY);
  localStorage.removeItem(REFRESH_KEY);
}

export function isCustomerSignedIn(): boolean {
  return Boolean(getCustomerAccessToken());
}
