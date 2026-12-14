import type { Category, MenuItem } from "@/types";
import {
  RESTAURANT_FACEBOOK_URL,
  RESTAURANT_INSTAGRAM_URL,
  RESTAURANT_MAPS_URL,
} from "@/lib/restaurant-links";
import { LANDING_FOOD } from "@/lib/landing-images";
import { mediaUrl } from "@/lib/mediaUrl";

function restaurantApiBase(): string {
  if (typeof window === "undefined") {
    const origin = (
      process.env.DJANGO_ORIGIN ||
      process.env.NEXT_PUBLIC_DJANGO_ORIGIN ||
      ""
    ).replace(/\/$/, "");
    if (!origin) {
      throw new Error(
        "DJANGO_ORIGIN (or NEXT_PUBLIC_DJANGO_ORIGIN) is not set"
      );
    }
    return `${origin}/api`;
  }
  return process.env.NEXT_PUBLIC_API_URL || "/api/proxy/api";
}

export type PublicRestaurant = {
  id: number;
  name: string;
  slug: string;
  description: string;
  phone: string;
  address: string;
  website: string;
  facebook_url: string;
  instagram_url: string;
  maps_url: string;
  logo_url: string;
  cover_image_url: string;
  android_apk_url: string;
  android_app_version: string;
  android_package_name: string;
  operating_hours: Record<
    string,
    { open?: string; close?: string; is_closed?: boolean }
  >;
  is_accepting_orders: boolean;
  delivery_fee: number;
  min_order_amount: number;
  estimated_delivery_minutes: number;
  tax_rate: number;
  digital_tax_rate: number;
};

export type PublicMenuCatalog = {
  categories: Category[];
  menuItems: MenuItem[];
};

const DAY_ORDER = [
  "monday",
  "tuesday",
  "wednesday",
  "thursday",
  "friday",
  "saturday",
  "sunday",
] as const;

const DAY_LABEL: Record<(typeof DAY_ORDER)[number], string> = {
  monday: "Monday",
  tuesday: "Tuesday",
  wednesday: "Wednesday",
  thursday: "Thursday",
  friday: "Friday",
  saturday: "Saturday",
  sunday: "Sunday",
};

/** Defaults for the Foodie's Lounge seed tenant when API fields are blank. */
function foodiesFallbacks(slug: string) {
  if (slug !== "foodies-lounge") return null;
  return {
    maps_url: RESTAURANT_MAPS_URL,
    facebook_url: RESTAURANT_FACEBOOK_URL,
    instagram_url: RESTAURANT_INSTAGRAM_URL,
    address: "Main D Ground Near Baba Tikka, Faisalabad",
    description:
      "An open-kitchen lounge where fire, spice, and slow craft meet every night.",
    tagline: "Plates worth lingering over",
  };
}

export function tenantLinks(restaurant: PublicRestaurant) {
  const fb = foodiesFallbacks(restaurant.slug);
  return {
    mapsUrl: restaurant.maps_url || fb?.maps_url || "",
    facebookUrl: restaurant.facebook_url || fb?.facebook_url || "",
    instagramUrl: restaurant.instagram_url || fb?.instagram_url || "",
    websiteUrl: restaurant.website || "",
    /** Empty when this tenant has no published app — storefront UI should hide App */
    apkPath: (restaurant.android_apk_url || "").trim(),
    apkVersion: (restaurant.android_app_version || "").trim(),
    logoUrl: mediaUrl(restaurant.logo_url) || "/logo.jpg",
    coverUrl: restaurant.cover_image_url || LANDING_FOOD.hero,
    address: restaurant.address || fb?.address || "Address coming soon",
    description:
      restaurant.description ||
      fb?.description ||
      "Fresh plates, warm service, and a kitchen that runs late.",
    tagline: fb?.tagline || "Come hungry. Leave lingering.",
  };
}

function formatClock(value?: string): string {
  if (!value) return "";
  const m = /^(\d{1,2}):(\d{2})$/.exec(value.trim());
  if (!m) return value;
  let h = Number(m[1]);
  const min = m[2];
  const ampm = h >= 12 ? "PM" : "AM";
  h = h % 12 || 12;
  return `${h}:${min} ${ampm}`;
}

export type HoursRow = {
  day: string;
  time: string;
  isClosed: boolean;
  /** lowercase day key e.g. monday */
  key: (typeof DAY_ORDER)[number];
};

/** Admin saves Title Case keys ("Monday"); some seeds use lowercase. */
function dayHoursEntry(
  hours: PublicRestaurant["operating_hours"],
  key: (typeof DAY_ORDER)[number],
) {
  const label = DAY_LABEL[key];
  return hours[label] ?? hours[key] ?? hours[key.toUpperCase()];
}

export function formatOperatingHours(
  hours: PublicRestaurant["operating_hours"] | undefined,
): HoursRow[] {
  if (!hours || !Object.keys(hours).length) {
    return [
      {
        day: "Monday – Thursday",
        time: "12:00 PM – 11:30 PM",
        isClosed: false,
        key: "monday",
      },
      {
        day: "Friday – Saturday",
        time: "12:00 PM – 12:30 AM",
        isClosed: false,
        key: "friday",
      },
      {
        day: "Sunday",
        time: "1:00 PM – 11:00 PM",
        isClosed: false,
        key: "sunday",
      },
    ];
  }

  return DAY_ORDER.map((key) => {
    const row = dayHoursEntry(hours, key);
    if (!row || row.is_closed) {
      return {
        day: DAY_LABEL[key],
        time: "Closed",
        isClosed: true,
        key,
      };
    }
    const open = formatClock(row.open);
    const close = formatClock(row.close);
    return {
      day: DAY_LABEL[key],
      time: open && close ? `${open} – ${close}` : "Hours vary",
      isClosed: false,
      key,
    };
  });
}

/** Live kitchen blurb from today's hours. */
export function hoursSubtitle(
  hours: PublicRestaurant["operating_hours"] | undefined,
): string {
  const rows = formatOperatingHours(hours);
  const todayKey = DAY_ORDER[new Date().getDay() === 0 ? 6 : new Date().getDay() - 1];
  const today = rows.find((r) => r.key === todayKey);
  if (!today || today.isClosed) return "Closed today — see the week below";
  return `Today ${today.time}`;
}

function mapPublicRestaurant(
  raw: Record<string, unknown>,
  fallbackSlug = "",
): PublicRestaurant {
  return {
    id: Number(raw.id),
    name: String(raw.name ?? ""),
    slug: String(raw.slug ?? fallbackSlug),
    description: String(raw.description ?? ""),
    phone: String(raw.phone ?? ""),
    address: String(raw.address ?? ""),
    website: String(raw.website ?? ""),
    facebook_url: String(raw.facebook_url ?? ""),
    instagram_url: String(raw.instagram_url ?? ""),
    maps_url: String(raw.maps_url ?? ""),
    logo_url: String(raw.logo_url ?? ""),
    cover_image_url: String(raw.cover_image_url ?? ""),
    android_apk_url: String(raw.android_apk_url ?? ""),
    android_app_version: String(raw.android_app_version ?? ""),
    android_package_name: String(raw.android_package_name ?? ""),
    operating_hours:
      (raw.operating_hours as PublicRestaurant["operating_hours"]) || {},
    is_accepting_orders: Boolean(raw.is_accepting_orders ?? true),
    delivery_fee: Number(raw.delivery_fee ?? 0) || 0,
    min_order_amount: Number(raw.min_order_amount ?? 0) || 0,
    estimated_delivery_minutes:
      Number(raw.estimated_delivery_minutes ?? 45) || 45,
    tax_rate: Number(raw.tax_rate ?? 0) || 0,
    digital_tax_rate: Number(raw.digital_tax_rate ?? 0) || 0,
  };
}

export async function fetchPublicRestaurants(): Promise<PublicRestaurant[]> {
  const res = await fetch(`${restaurantApiBase()}/restaurant/`, {
    cache: "no-store",
    headers: { Accept: "application/json" },
  });
  if (!res.ok) {
    throw new Error(`Could not load restaurants (${res.status})`);
  }
  const data = (await res.json()) as
    | Record<string, unknown>[]
    | { results?: Record<string, unknown>[] };
  const rows = Array.isArray(data) ? data : (data.results ?? []);
  return rows
    .map((row) => mapPublicRestaurant(row))
    .filter((r) => r.slug && r.name)
    .sort((a, b) => a.name.localeCompare(b.name));
}

export async function fetchPublicRestaurant(
  slug: string,
): Promise<PublicRestaurant> {
  const res = await fetch(
    `${restaurantApiBase()}/restaurant/${encodeURIComponent(slug)}/`,
    {
      cache: "no-store",
      headers: { Accept: "application/json" },
    },
  );
  if (!res.ok) {
    throw new Error(
      res.status === 404
        ? "Restaurant not found"
        : `Could not load restaurant (${res.status})`,
    );
  }
  const raw = (await res.json()) as Record<string, unknown>;
  return mapPublicRestaurant(raw, slug);
}

export async function fetchPublicMenuCatalog(
  restaurantId: number,
): Promise<PublicMenuCatalog> {
  const res = await fetch("/api/menu", {
    cache: "no-store",
    headers: {
      Accept: "application/json",
      "X-Restaurant-Id": String(restaurantId),
    },
  });
  if (!res.ok) {
    throw new Error(`Could not load menu (${res.status})`);
  }
  const data = (await res.json()) as {
    categories?: Category[];
    menuItems?: MenuItem[];
  };
  return {
    categories: data.categories ?? [],
    menuItems: data.menuItems ?? [],
  };
}
