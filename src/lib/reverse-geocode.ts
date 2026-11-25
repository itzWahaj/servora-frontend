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

export async function reverseGeocode(
  latitude: number,
  longitude: number
): Promise<ReverseGeocodeResult> {
  const url = `/api/geocode/reverse?lat=${encodeURIComponent(String(latitude))}&lon=${encodeURIComponent(String(longitude))}`;
  const res = await fetch(url, { cache: "no-store" });
  if (!res.ok) throw new Error("Could not look up this location");

  const data = (await res.json()) as NominatimResponse;
  const a = data.address || {};
  const road = first(a.road, a.pedestrian);
  const house = first(a.house_number);
  const street = house && road ? `${house} ${road}` : road || house;
  const area = first(
    a.suburb,
    a.neighbourhood,
    a.residential,
    a.city_district
  );
  const city = first(
    a.city,
    a.town,
    a.village,
    a.municipality,
    a.county,
    a.state
  );

  return {
    city: city || "Faisalabad",
    address_line_1:
      street ||
      (data.display_name ? data.display_name.split(",")[0]?.trim() : "") ||
      "Current location",
    address_line_2: area,
  };
}
