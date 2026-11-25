"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import type { ItemModifier, MenuItem } from "@/types";

export type CartLine = {
  key: string;
  menu_item: MenuItem;
  quantity: number;
  notes: string;
  selected_modifiers: ItemModifier[];
  unit_price: number;
  loyalty_reward_id?: number;
  loyalty_points_cost?: number;
};

type CustomerCartContextValue = {
  restaurantId: number;
  lines: CartLine[];
  itemCount: number;
  subtotal: number;
  rewardPointsReserved: number;
  addItem: (
    item: MenuItem,
    modifiers: ItemModifier[],
    quantity?: number,
    notes?: string
  ) => void;
  addRewardItem: (
    item: MenuItem,
    rewardId: number,
    pointsCost: number
  ) => void;
  setQuantity: (key: string, quantity: number) => void;
  removeLine: (key: string) => void;
  clearCart: () => void;
};

const CustomerCartContext = createContext<CustomerCartContextValue | null>(
  null
);

function lineKey(itemId: number, modifiers: ItemModifier[], notes: string) {
  const modIds = modifiers
    .map((m) => m.id)
    .sort((a, b) => a - b)
    .join(",");
  return `${itemId}:${modIds}:${notes.trim()}`;
}

function rewardLineKey(rewardId: number, itemId: number) {
  return `reward:${rewardId}:${itemId}`;
}

function unitPrice(item: MenuItem, modifiers: ItemModifier[]) {
  const extras = modifiers.reduce(
    (sum, m) => sum + Number(m.price_adjustment || 0),
    0
  );
  return Number(item.price) + extras;
}

function storageKey(restaurantId: number) {
  return `fl_cart_${restaurantId}`;
}

export function CustomerCartProvider({
  restaurantId,
  children,
}: {
  restaurantId: number;
  children: React.ReactNode;
}) {
  const [lines, setLines] = useState<CartLine[]>(() => {
    if (typeof window === "undefined") return [];
    try {
      const raw = sessionStorage.getItem(storageKey(restaurantId));
      if (!raw) return [];
      const parsed = JSON.parse(raw) as CartLine[];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });
  const [activeRestaurantId, setActiveRestaurantId] = useState(restaurantId);
  if (activeRestaurantId !== restaurantId) {
    setActiveRestaurantId(restaurantId);
    try {
      const raw = sessionStorage.getItem(storageKey(restaurantId));
      const parsed = raw ? (JSON.parse(raw) as CartLine[]) : [];
      setLines(Array.isArray(parsed) ? parsed : []);
    } catch {
      setLines([]);
    }
  }

  useEffect(() => {
    try {
      sessionStorage.setItem(storageKey(restaurantId), JSON.stringify(lines));
    } catch {
      /* ignore quota */
    }
  }, [lines, restaurantId]);

  const addItem = useCallback(
    (
      item: MenuItem,
      modifiers: ItemModifier[],
      quantity = 1,
      notes = ""
    ) => {
      const key = lineKey(item.id, modifiers, notes);
      const price = unitPrice(item, modifiers);
      setLines((prev) => {
        const existing = prev.find((l) => l.key === key);
        if (existing) {
          return prev.map((l) =>
            l.key === key
              ? { ...l, quantity: l.quantity + quantity }
              : l
          );
        }
        return [
          ...prev,
          {
            key,
            menu_item: item,
            quantity,
            notes: notes.trim(),
            selected_modifiers: modifiers,
            unit_price: price,
          },
        ];
      });
    },
    []
  );

  const addRewardItem = useCallback(
    (item: MenuItem, rewardId: number, pointsCost: number) => {
      const key = rewardLineKey(rewardId, item.id);
      setLines((prev) => {
        if (prev.some((l) => l.key === key)) return prev;
        return [
          ...prev,
          {
            key,
            menu_item: { ...item, price: 0 },
            quantity: 1,
            notes: "",
            selected_modifiers: [],
            unit_price: 0,
            loyalty_reward_id: rewardId,
            loyalty_points_cost: pointsCost,
          },
        ];
      });
    },
    []
  );

  const setQuantity = useCallback((key: string, quantity: number) => {
    setLines((prev) => {
      if (quantity <= 0) return prev.filter((l) => l.key !== key);
      return prev.map((l) => {
        if (l.key !== key) return l;
        // Reward lines stay at qty 1
        if (l.loyalty_reward_id != null) return l;
        return { ...l, quantity };
      });
    });
  }, []);

  const removeLine = useCallback((key: string) => {
    setLines((prev) => prev.filter((l) => l.key !== key));
  }, []);

  const clearCart = useCallback(() => setLines([]), []);

  const itemCount = useMemo(
    () => lines.reduce((n, l) => n + l.quantity, 0),
    [lines]
  );
  const subtotal = useMemo(
    () =>
      lines.reduce((n, l) => {
        if (l.loyalty_reward_id != null) return n;
        return n + l.unit_price * l.quantity;
      }, 0),
    [lines]
  );
  const rewardPointsReserved = useMemo(
    () =>
      lines.reduce(
        (n, l) => n + (l.loyalty_points_cost ? l.loyalty_points_cost : 0),
        0
      ),
    [lines]
  );

  const value = useMemo(
    () => ({
      restaurantId,
      lines,
      itemCount,
      subtotal,
      rewardPointsReserved,
      addItem,
      addRewardItem,
      setQuantity,
      removeLine,
      clearCart,
    }),
    [
      restaurantId,
      lines,
      itemCount,
      subtotal,
      rewardPointsReserved,
      addItem,
      addRewardItem,
      setQuantity,
      removeLine,
      clearCart,
    ]
  );

  return (
    <CustomerCartContext.Provider value={value}>
      {children}
    </CustomerCartContext.Provider>
  );
}

export function useCustomerCart() {
  const ctx = useContext(CustomerCartContext);
  if (!ctx) {
    throw new Error("useCustomerCart must be used within CustomerCartProvider");
  }
  return ctx;
}
