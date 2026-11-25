/**
 * Web location helpers — same contract as mobile:
 * round lat/lng to 6 decimals, reverse-geocode for street/city labels only.
 */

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

/** Fetch reverse-geocode via our API proxy, then format like mobile. */
export async function reverseGeocode(
  latitude: number,
  longitude: number,
  preferredCity?: string
): Promise<ReverseGeocodeResult & { latitude: number; longitude: number }> {
  const lat = roundCoord(latitude)!;
  const lng = roundCoord(longitude)!;
  const preferred = preferredCity?.trim() || "Faisalabad";

  const url = new URL("/api/geocode/reverse", window.location.origin);
  url.searchParams.set("lat", String(lat));
  url.searchParams.set("lon", String(lng));
  url.searchParams.set("city", preferred);
  url.searchParams.set("raw", "1");

  const res = await fetch(url.toString(), { cache: "no-store" });
  if (!res.ok) {
    return {
      latitude: lat,
      longitude: lng,
      city: preferred,
      address_line_1: `Near ${lat.toFixed(5)}, ${lng.toFixed(5)}`,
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
        address_line_1:
          data.address_line_1 || `Near ${lat.toFixed(5)}, ${lng.toFixed(5)}`,
        address_line_2: data.address_line_2 || "",
        approximate: true,
      };

  return {
    latitude: lat,
    longitude: lng,
    city: sanitizeCity(formatted.city || preferred, preferred),
    address_line_1: formatted.address_line_1,
    address_line_2: formatted.address_line_2,
    approximate: formatted.approximate,
  };
}
