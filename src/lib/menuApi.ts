import type { Category, MenuItem } from "@/types";
import { getAccessToken, getActiveRestaurantId } from "./auth";

export type MenuCatalog = {
  categories: Category[];
  menuItems: MenuItem[];
  updatedAt: string;
};

async function parseJson<T>(res: Response): Promise<T> {
  if (!res.ok) {
    let detail = `Menu API ${res.status}`;
    try {
      const body = await res.json();
      detail = body?.detail || body?.error || detail;
    } catch {
      /* ignore */
    }
    throw new Error(detail);
  }
  return res.json();
}

function menuHeaders(json = false): HeadersInit {
  const token = getAccessToken();
  const rid = getActiveRestaurantId();
  const headers: Record<string, string> = {};
  if (json) headers["Content-Type"] = "application/json";
  if (token) headers.Authorization = `Bearer ${token}`;
  if (rid) headers["X-Restaurant-Id"] = String(rid);
  return headers;
}

export async function loadMenuCatalog(): Promise<MenuCatalog> {
  const res = await fetch("/api/menu", {
    cache: "no-store",
    headers: menuHeaders(),
  });
  return parseJson<MenuCatalog>(res);
}

export async function saveMenuCatalog(
  categories: Category[],
  menuItems: MenuItem[]
): Promise<MenuCatalog> {
  const res = await fetch("/api/menu", {
    method: "PUT",
    headers: menuHeaders(true),
    body: JSON.stringify({ categories, menuItems }),
  });
  return parseJson<MenuCatalog>(res);
}
