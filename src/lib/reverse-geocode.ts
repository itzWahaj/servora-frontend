/**
 * Web location helpers — same contract as mobile:
 * round lat/lng to 6 decimals, reverse-geocode for street/city labels only.
 */

import { encodePlusCode } from "@/lib/plus-code";

export type ReverseGeocodeResult = {
  city: string;
  address_line_1: string;
  address_line_2: string;
  approximate: boolean;
};

export function roundCoord(value: number | null | undefined): number | null {
  if (value == null || !Number.isFinite(value)) return null;
  return Math.round(value * 1e6) / 1e6;
}

/** City centers used to reject browser IP pins that land in the wrong district. */
const CITY_ANCHORS: Record<string, { lat: number; lng: number; radiusKm: number }> =
  {
    faisalabad: { lat: 31.4504, lng: 73.135, radiusKm: 35 },
  };

function toRad(deg: number) {
  return (deg * Math.PI) / 180;
}

/** Haversine distance in km. */
export function distanceKm(
  a: { latitude: number; longitude: number },
  b: { latitude: number; longitude: number }
): number {
  const R = 6371;
  const dLat = toRad(b.latitude - a.latitude);
  const dLng = toRad(b.longitude - a.longitude);
  const lat1 = toRad(a.latitude);
  const lat2 = toRad(b.latitude);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
}

export function anchorForCity(city: string) {
  return CITY_ANCHORS[city.trim().toLowerCase()] || null;
}

/**
 * Browser geolocation (esp. desktop) often returns an ISP pin tens of km away.
 * Mobile GPS is usually fine — this guards the web path.
 */
export function isPinNearDeliveryCity(
  latitude: number,
  longitude: number,
  preferredCity: string,
  accuracyMeters?: number | null
): { ok: boolean; reason?: string } {
  if (
    accuracyMeters != null &&
    Number.isFinite(accuracyMeters) &&
    accuracyMeters > 5000
  ) {
    return {
      ok: false,
      reason:
        "Browser location is too imprecise. Enter your street address manually.",
    };
  }
  const anchor = anchorForCity(preferredCity);
  if (!anchor) return { ok: true };
  const km = distanceKm(
    { latitude, longitude },
    { latitude: anchor.lat, longitude: anchor.lng }
  );
  if (km > anchor.radiusKm) {
    return {
      ok: false,
      reason: `Your device pin is ~${Math.round(km)} km from ${preferredCity} (often wrong on desktop). Enter your ${preferredCity} address manually.`,
    };
  }
  return { ok: true };
}

/** Pull city from a freeform restaurant address like "…, Faisalabad". */
export function cityFromAddress(address?: string | null): string {
  if (!address?.trim()) return "";
  const parts = address
    .split(",")
    .map((p) => p.trim())
    .filter(Boolean);
  for (let i = parts.length - 1; i >= 0; i--) {
    const part = parts[i];
    if (!isPostcode(part) && !/^pakistan$/i.test(part)) return part;
  }
  return "";
}

export function isPostcode(value: string) {
  return /^\d{4,6}$/.test(value.trim());
}

export function sanitizeCity(value: string, preferred: string) {
  const v = value.trim();
  if (!v || isPostcode(v)) return preferred || "Faisalabad";
  const lower = v.toLowerCase();
  if (
    preferred &&
    (lower === "punjab" ||
      lower === "pakistan" ||
      lower.includes("district") ||
      lower.includes("jhang"))
  ) {
    return preferred;
  }
  return v;
}

function escapeRegExp(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function uniqParts(parts: Array<string | null | undefined>): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const part of parts) {
    const trimmed = (part ?? "").trim().replace(/\s+/g, " ");
    if (!trimmed) continue;
    const key = trimmed.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(trimmed);
  }
  return out;
}

/**
 * Mirror mobile `formatGeocodedAddress`: prefer a readable street line,
 * strip city/region/postcode/country from the end, flag approximate fills.
 */
export function formatGeocodedAddress(
  place: {
    formattedAddress?: string;
    street?: string;
    streetNumber?: string;
    name?: string;
    district?: string;
    subregion?: string;
    city?: string;
    region?: string;
    country?: string;
    postalCode?: string;
  },
  coords: { latitude: number; longitude: number }
): ReverseGeocodeResult {
  const cityRaw =
    place.city?.trim() ||
    place.subregion?.trim() ||
    place.district?.trim() ||
    place.region?.trim() ||
    "";

  const cityKey = cityRaw.toLowerCase();
  const notCity = (value?: string | null) => {
    const t = value?.trim();
    if (!t) return null;
    return t.toLowerCase() === cityKey ? null : t;
  };

  if (place.formattedAddress?.trim()) {
    let street = place.formattedAddress.trim().replace(/\s+/g, " ");
    for (const drop of uniqParts([
      cityRaw,
      place.region,
      place.country,
      place.postalCode,
    ])) {
      street = street
        .replace(new RegExp(`(,\\s*)?${escapeRegExp(drop)}\\s*$`, "i"), "")
        .trim()
        .replace(/,\s*$/, "");
    }
    if (street.length >= 5) {
      return {
        address_line_1: street,
        address_line_2: "",
        city: cityRaw,
        approximate: !place.street && !place.streetNumber,
      };
    }
    return {
      address_line_1: place.formattedAddress.trim(),
      address_line_2: "",
      city: cityRaw,
      approximate: true,
    };
  }

  const streetLine = uniqParts([
    place.streetNumber,
    place.street,
    notCity(place.name),
    notCity(place.district),
  ]).join(", ");

  if (streetLine.length >= 5) {
    return {
      address_line_1: streetLine,
      address_line_2: notCity(place.subregion) || "",
      city: cityRaw,
      approximate: !place.street && !place.streetNumber,
    };
  }

  const area = uniqParts([
    notCity(place.district),
    notCity(place.subregion),
    notCity(place.name),
  ])[0];

  if (area) {
    return {
      address_line_1: `Near ${area}`,
      address_line_2: "",
      city: cityRaw,
      approximate: true,
    };
  }

  return {
    address_line_1: `Near ${coords.latitude.toFixed(5)}, ${coords.longitude.toFixed(5)}`,
    address_line_2: "",
    city: cityRaw,
    approximate: true,
  };
}

function isCityOnlyLabel(street: string, city: string) {
  const s = street.trim().toLowerCase();
  const c = city.trim().toLowerCase();
  if (!s) return true;
  if (s === c) return true;
  if (s === `${c}, punjab` || s === `${c} punjab`) return true;
  if (/^(punjab|pakistan)(,|$)/i.test(street.trim())) return true;
  return false;
}

/**
 * Build a mobile-like line: `C4GH+V37, Ahmed St, Saeed Colony`
 * Plus Code from lat/lng (same idea as Google on Android).
 */
function mobileStyleStreet(
  plusCode: string,
  street: string,
  area: string,
  city: string
): { address_line_1: string; address_line_2: string; approximate: boolean } {
  const cityOnly = isCityOnlyLabel(street, city);
  const road = cityOnly ? "" : street.trim();
  const suburb = area.trim();
  const parts = [plusCode, road, suburb].filter(Boolean);
  return {
    address_line_1: parts.join(", "),
    address_line_2: suburb && road ? suburb : "",
    approximate: !road,
  };
}

/** Fetch reverse-geocode via our API proxy, then format like mobile. */
export async function reverseGeocode(
  latitude: number,
  longitude: number,
  preferredCity?: string
): Promise<ReverseGeocodeResult & { latitude: number; longitude: number }> {
  const lat = roundCoord(latitude)!;
  const lng = roundCoord(longitude)!;
  const preferred = preferredCity?.trim() || "Faisalabad";
  const plusCode = encodePlusCode(lat, lng);

  const url = new URL("/api/geocode/reverse", window.location.origin);
  url.searchParams.set("lat", String(lat));
  url.searchParams.set("lon", String(lng));
  url.searchParams.set("city", preferred);

  let res: Response;
  try {
    const signal =
      typeof AbortSignal !== "undefined" && "timeout" in AbortSignal
        ? AbortSignal.timeout(10_000)
        : undefined;
    res = await fetch(url.toString(), { cache: "no-store", signal });
  } catch {
    return {
      latitude: lat,
      longitude: lng,
      city: preferred,
      address_line_1: plusCode,
      address_line_2: "",
      approximate: true,
    };
  }
  if (!res.ok) {
    return {
      latitude: lat,
      longitude: lng,
      city: preferred,
      address_line_1: plusCode,
      address_line_2: "",
      approximate: true,
    };
  }

  const data = (await res.json()) as {
    city?: string;
    address_line_1?: string;
    address_line_2?: string;
    place?: {
      formattedAddress?: string;
      street?: string;
      streetNumber?: string;
      name?: string;
      district?: string;
      subregion?: string;
      city?: string;
      region?: string;
      country?: string;
      postalCode?: string;
    };
  };

  const formatted = data.place
    ? formatGeocodedAddress(data.place, { latitude: lat, longitude: lng })
    : {
        city: data.city || preferred,
        address_line_1: data.address_line_1 || "",
        address_line_2: data.address_line_2 || "",
        approximate: true,
      };

  const city = sanitizeCity(formatted.city || preferred, preferred);
  const styled = mobileStyleStreet(
    plusCode,
    formatted.address_line_1,
    formatted.address_line_2 ||
      data.place?.subregion ||
      data.place?.district ||
      "",
    city
  );

  return {
    latitude: lat,
    longitude: lng,
    city,
    address_line_1: styled.address_line_1,
    address_line_2: styled.address_line_2,
    approximate: styled.approximate,
  };
}
