/** Pickup / delivery choice for the public order flow (session-scoped). */

export type FulfillmentPrefs = {
  orderType: "pickup" | "delivery";
  city: string;
  address_line_1: string;
  address_line_2?: string;
  latitude?: number | null;
  longitude?: number | null;
};

function storageKey(restaurantId: number) {
  return `fl_fulfill_${restaurantId}`;
}

export function getFulfillmentPrefs(
  restaurantId: number
): FulfillmentPrefs | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = sessionStorage.getItem(storageKey(restaurantId));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as FulfillmentPrefs;
    if (parsed?.orderType !== "pickup" && parsed?.orderType !== "delivery") {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function saveFulfillmentPrefs(
  restaurantId: number,
  prefs: FulfillmentPrefs
) {
  sessionStorage.setItem(storageKey(restaurantId), JSON.stringify(prefs));
}

export function hasFulfillmentPrefs(restaurantId: number): boolean {
  return Boolean(getFulfillmentPrefs(restaurantId));
}
