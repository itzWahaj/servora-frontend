/** Reverse-geocode lat/lng via same-origin Nominatim proxy. */

export type ReverseGeocodeResult = {
  city: string;
  address_line_1: string;
  address_line_2: string;
};

type NominatimAddress = {
  house_number?: string;
  road?: string;
  pedestrian?: string;
  suburb?: string;
  neighbourhood?: string;
  residential?: string;
  quarter?: string;
  city_district?: string;
  city?: string;
  town?: string;
  village?: string;
  municipality?: string;
  county?: string;
  state?: string;
};

type NominatimResponse = {
  display_name?: string;
  address?: NominatimAddress;
};

function first(...vals: (string | undefined)[]) {
  for (const v of vals) {
    const t = v?.trim();
    if (t) return t;
  }
  return "";
}

/** Pull city from a freeform restaurant address like "…, Faisalabad". */
export function cityFromAddress(address?: string | null): string {
  if (!address?.trim()) return "";
  const parts = address
    .split(",")
    .map((p) => p.trim())
    .filter(Boolean);
  return parts[parts.length - 1] || "";
}

function samePlace(a: string, b: string) {
  return a.trim().toLowerCase() === b.trim().toLowerCase();
}

export async function reverseGeocode(
  latitude: number,
  longitude: number,
  preferredCity?: string
): Promise<ReverseGeocodeResult> {
  const url = `/api/geocode/reverse?lat=${encodeURIComponent(String(latitude))}&lon=${encodeURIComponent(String(longitude))}`;
  const res = await fetch(url, { cache: "no-store" });
  if (!res.ok) throw new Error("Could not look up this location");

  const data = (await res.json()) as NominatimResponse;
  const a = data.address || {};

  // Never use county/state as city — in Pakistan that is often the wrong district (e.g. Jhang).
  const locality = first(a.city, a.town, a.village, a.municipality);
  const preferred = preferredCity?.trim() || "";
  const city = preferred || locality || "Faisalabad";

  const road = first(a.road, a.pedestrian);
  const house = first(a.house_number);
  const street = house && road ? `${house} ${road}` : road;

  const area = first(
    a.suburb,
    a.neighbourhood,
    a.residential,
    a.quarter,
    a.city_district
  );

  let address_line_1 = street;
  let address_line_2 = area;

  // If OSM has no road, use area for street once — don't duplicate into both fields
  if (!address_line_1 && area) {
    address_line_1 = area;
    address_line_2 = "";
  }

  if (!address_line_1 && data.display_name) {
    const head = data.display_name.split(",")[0]?.trim() || "";
    if (head && !samePlace(head, city)) address_line_1 = head;
  }

  if (!address_line_1) {
    address_line_1 = "Near current location";
  }

  if (address_line_2 && samePlace(address_line_1, address_line_2)) {
    address_line_2 = "";
  }

  return {
    city,
    address_line_1,
    address_line_2,
  };
}
