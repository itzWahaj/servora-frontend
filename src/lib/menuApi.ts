import type { Category, MenuItem } from "@/types";

export type MenuCatalog = {
  categories: Category[];
  menuItems: MenuItem[];
  updatedAt: string;
};

async function parseJson<T>(res: Response): Promise<T> {
  if (!res.ok) {
    throw new Error(`Menu API ${res.status}`);
  }
  return res.json();
}

export async function loadMenuCatalog(): Promise<MenuCatalog> {
  const res = await fetch("/api/menu", { cache: "no-store" });
  return parseJson<MenuCatalog>(res);
}

export async function saveMenuCatalog(
  categories: Category[],
  menuItems: MenuItem[]
): Promise<MenuCatalog> {
  const res = await fetch("/api/menu", {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ categories, menuItems }),
  });
  return parseJson<MenuCatalog>(res);
}
