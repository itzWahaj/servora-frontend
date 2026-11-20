"use client";

import React, {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import type { Category, MenuItem } from "@/types";
import {
  fetchPublicMenuCatalog,
  tenantLinks,
  type PublicRestaurant,
} from "@/lib/tenant-public";

type TenantPublicContextValue = {
  restaurant: PublicRestaurant;
  links: ReturnType<typeof tenantLinks>;
  categories: Category[];
  menuItems: MenuItem[];
  menuLoading: boolean;
  basePath: string;
};

const TenantPublicContext = createContext<TenantPublicContextValue | null>(
  null,
);

export function TenantPublicProvider({
  restaurant: initial,
  children,
}: {
  restaurant: PublicRestaurant;
  children: React.ReactNode;
}) {
  const [categories, setCategories] = useState<Category[]>([]);
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [menuLoading, setMenuLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    const id = window.setTimeout(() => {
      if (cancelled) return;
      setMenuLoading(true);
      void fetchPublicMenuCatalog(initial.id)
        .then((catalog) => {
          if (cancelled) return;
          setCategories(catalog.categories);
          setMenuItems(catalog.menuItems);
        })
        .catch(() => {
          if (cancelled) return;
          setCategories([]);
          setMenuItems([]);
        })
        .finally(() => {
          if (!cancelled) setMenuLoading(false);
        });
    }, 0);
    return () => {
      cancelled = true;
      window.clearTimeout(id);
    };
  }, [initial.id]);

  const value = useMemo<TenantPublicContextValue>(
    () => ({
      restaurant: initial,
      links: tenantLinks(initial),
      categories,
      menuItems,
      menuLoading,
      basePath: `/restaurants/${initial.slug}`,
    }),
    [initial, categories, menuItems, menuLoading],
  );

  return (
    <TenantPublicContext.Provider value={value}>
      {children}
    </TenantPublicContext.Provider>
  );
}

export function useTenantPublic(): TenantPublicContextValue {
  const ctx = useContext(TenantPublicContext);
  if (!ctx) {
    throw new Error("useTenantPublic must be used within TenantPublicProvider");
  }
  return ctx;
}

export function useTenantPublicOptional(): TenantPublicContextValue | null {
  return useContext(TenantPublicContext);
}
