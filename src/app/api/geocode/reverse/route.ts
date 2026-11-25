import { NextRequest, NextResponse } from "next/server";

export const maxDuration = 15;

type PlaceLike = {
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

type Normalized = {
  city: string;
  address_line_1: string;
  address_line_2: string;
  place: PlaceLike;
};

function first(...vals: (string | undefined | null)[]) {
  for (const v of vals) {
    const t = String(v ?? "").trim();
    if (t) return t;
  }
  return "";
}

function looksLikePostcode(value: string) {
  return /^\d{4,6}$/.test(value.trim());
}

function cleanCity(value: string, preferred: string) {
  const v = value.trim();
  if (!v || looksLikePostcode(v)) return preferred || "Faisalabad";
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
  return preferred || v;
}

async function fromNominatim(
  lat: string,
  lon: string
): Promise<Normalized | null> {
  const url = new URL("https://nominatim.openstreetmap.org/reverse");
  url.searchParams.set("format", "jsonv2");
  url.searchParams.set("lat", lat);
  url.searchParams.set("lon", lon);
  // Street-level — matches mobile Plus Code + road detail better
  url.searchParams.set("zoom", "18");
  url.searchParams.set("addressdetails", "1");

  const res = await fetch(url.toString(), {
    headers: {
      Accept: "application/json",
      "Accept-Language": "en",
      "User-Agent": "FoodiesLoungeAdmin/1.0 (order-fulfillment)",
    },
    cache: "no-store",
  });
  if (!res.ok) return null;

  const data = (await res.json()) as {
    display_name?: string;
    name?: string;
    address?: Record<string, string>;
  };
  const a = data.address || {};
  const road = first(a.road, a.pedestrian, a.residential);
  const house = first(a.house_number);
  const suburb = first(
    a.suburb,
    a.neighbourhood,
    a.neighborhood,
    a.quarter,
    a.city_district,
    a.city_block
  );
  const locality = first(a.city, a.town, a.village, a.municipality);

  const place: PlaceLike = {
    formattedAddress: data.display_name,
    street: road || undefined,
    streetNumber: house || undefined,
    name: first(data.name, suburb) || undefined,
    district: suburb || undefined,
    subregion: suburb || undefined,
    city: locality || undefined,
    region: first(a.state) || undefined,
    country: a.country,
    postalCode: a.postcode,
  };

  const street = house && road ? `${house} ${road}` : road;
  return {
    city: locality,
    address_line_1: street || suburb || "",
    address_line_2: street && suburb ? suburb : suburb && !street ? "" : "",
    place,
  };
}

async function fromBigDataCloud(
  lat: string,
  lon: string
): Promise<Normalized | null> {
  const url = new URL(
    "https://api.bigdatacloud.net/data/reverse-geocode-client"
  );
  url.searchParams.set("latitude", lat);
  url.searchParams.set("longitude", lon);
  url.searchParams.set("localityLanguage", "en");

  const res = await fetch(url.toString(), { cache: "no-store" });
  if (!res.ok) return null;
  const data = (await res.json()) as {
    city?: string;
    locality?: string;
    principalSubdivision?: string;
    countryName?: string;
    postcode?: string;
    localityInfo?: {
      administrative?: { name?: string; description?: string }[];
      informative?: { name?: string; description?: string }[];
    };
  };

  const admins = data.localityInfo?.administrative || [];
  const infos = data.localityInfo?.informative || [];
  const suburb = first(
    ...infos
      .filter((i) =>
        /suburb|neighbourhood|neighborhood|quarter|colony|mohalla/i.test(
          i.description || ""
        )
      )
      .map((i) => i.name),
    ...admins
      .filter((a) => /suburb|neighbourhood|quarter/i.test(a.description || ""))
      .map((a) => a.name)
  );
  const road = first(
    ...infos
      .filter((i) => /road|street|path/i.test(i.description || ""))
      .map((i) => i.name)
  );
  const locality = first(data.city, data.locality);
  const region = first(data.principalSubdivision);

  const place: PlaceLike = {
    formattedAddress: [road, suburb, locality, region, data.countryName]
      .filter(Boolean)
      .join(", "),
    street: road || undefined,
    name: suburb || undefined,
    district: suburb || undefined,
    subregion: suburb || undefined,
    city: locality || undefined,
    region: region || undefined,
    country: data.countryName,
    postalCode: data.postcode,
  };

  return {
    city: locality,
    address_line_1: road || suburb || "",
    address_line_2: road && suburb ? suburb : "",
    place,
  };
}

/** Same-origin proxy — Nominatim street-level first (closer to mobile detail). */
export async function GET(req: NextRequest) {
  const lat = req.nextUrl.searchParams.get("lat");
  const lon = req.nextUrl.searchParams.get("lon");
  const preferred = (req.nextUrl.searchParams.get("city") || "").trim();

  if (!lat || !lon) {
    return NextResponse.json(
      { detail: "lat and lon are required" },
      { status: 400 }
    );
  }

  try {
    const nominatim = await fromNominatim(lat, lon);
    const big = await fromBigDataCloud(lat, lon);
    // Prefer the result that actually has a road/suburb, not just city
    const scored = (n: Normalized | null) => {
      if (!n) return -1;
      let s = 0;
      if (n.place.street) s += 3;
      if (n.place.streetNumber) s += 1;
      if (n.place.district || n.place.subregion) s += 2;
      if (n.address_line_1) s += 1;
      return s;
    };
    const primary =
      scored(nominatim) >= scored(big) ? nominatim || big : big || nominatim;
    if (!primary) {
      return NextResponse.json(
        { detail: "Geocoder unavailable" },
        { status: 502 }
      );
    }

    const city = cleanCity(primary.city, preferred || "Faisalabad");
    return NextResponse.json({
      city,
      address_line_1: primary.address_line_1,
      address_line_2: primary.address_line_2,
      place: {
        ...primary.place,
        city: cleanCity(primary.place.city || "", preferred || "Faisalabad"),
      },
      latitude: Number(lat),
      longitude: Number(lon),
    });
  } catch {
    return NextResponse.json(
      { detail: "Geocoder request failed" },
      { status: 502 }
    );
  }
}
