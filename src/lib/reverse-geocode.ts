/** Reverse-geocode lat/lng via same-origin proxy (normalized English fields). */

export type ReverseGeocodeResult = {
  city: string;
  address_line_1: string;
  address_line_2: string;
};

/** Pull city from a freeform restaurant address like "…, Faisalabad". */
export function cityFromAddress(address?: string | null): string {
  if (!address?.trim()) return "";
  const parts = address
    .split(",")
    .map((p) => p.trim())
    .filter(Boolean);
  // Skip trailing postal codes like 38000
  for (let i = parts.length - 1; i >= 0; i--) {
    const part = parts[i];
    if (!/^\d{4,6}$/.test(part) && !/^pakistan$/i.test(part)) {
      return part;
    }
  }
  return "";
}

export async function reverseGeocode(
  latitude: number,
  longitude: number,
  preferredCity?: string
): Promise<ReverseGeocodeResult> {
  const preferred = preferredCity?.trim() || "Faisalabad";
  const url = new URL("/api/geocode/reverse", window.location.origin);
  url.searchParams.set("lat", String(latitude));
  url.searchParams.set("lon", String(longitude));
  url.searchParams.set("city", preferred);

  const res = await fetch(url.toString(), { cache: "no-store" });
  if (!res.ok) throw new Error("Could not look up this location");

  const data = (await res.json()) as Partial<ReverseGeocodeResult>;
  const city = (data.city || preferred).trim() || preferred;
  // Never allow a postcode to land in City
  const safeCity = /^\d{4,6}$/.test(city) ? preferred : city;

  return {
    city: safeCity,
    address_line_1: (data.address_line_1 || "Near current location").trim(),
    address_line_2: (data.address_line_2 || "").trim(),
  };
}
