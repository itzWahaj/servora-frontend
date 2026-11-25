import { NextRequest, NextResponse } from "next/server";

export const maxDuration = 15;

type Normalized = {
  city: string;
  address_line_1: string;
  address_line_2: string;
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
  // Never treat province/district-only labels as the delivery city when we have a preferred city
  const lower = v.toLowerCase();
  if (
    preferred &&
    (lower === "punjab" ||
      lower === "pakistan" ||
      lower.includes("district"))
  ) {
    return preferred;
  }
  return preferred || v;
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
    postcode?: string;
    localityInfo?: {
      administrative?: { name?: string; order?: number; description?: string }[];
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

  const roadish = first(
    ...infos
      .filter((i) => /road|street|path/i.test(i.description || ""))
      .map((i) => i.name)
  );

  const locality = first(data.city, data.locality);
  const street = roadish || suburb || first(data.locality);
  const area = roadish ? suburb : "";

  if (!street && !locality) return null;

  return {
    city: locality,
    address_line_1: street || "Near current location",
    address_line_2: area && area !== street ? area : "",
  };
}

async function fromNominatim(
  lat: string,
  lon: string
): Promise<Normalized | null> {
  const url = new URL("https://nominatim.openstreetmap.org/reverse");
  url.searchParams.set("format", "jsonv2");
  url.searchParams.set("lat", lat);
  url.searchParams.set("lon", lon);
  url.searchParams.set("zoom", "17");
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
    address?: Record<string, string>;
  };
  const a = data.address || {};
  const road = first(a.road, a.pedestrian);
  const house = first(a.house_number);
  const street = house && road ? `${house} ${road}` : road;
  const area = first(
    a.suburb,
    a.neighbourhood,
    a.neighborhood,
    a.residential,
    a.quarter,
    a.city_district
  );
  // Never use postcode / county / state as city
  const locality = first(a.city, a.town, a.village, a.municipality);

  let address_line_1 = street;
  let address_line_2 = area;
  if (!address_line_1 && area) {
    address_line_1 = area;
    address_line_2 = "";
  }
  if (!address_line_1 && data.display_name) {
    const head = data.display_name.split(",")[0]?.trim() || "";
    if (head && !looksLikePostcode(head)) address_line_1 = head;
  }

  return {
    city: locality,
    address_line_1: address_line_1 || "Near current location",
    address_line_2:
      address_line_2 && address_line_2 !== address_line_1
        ? address_line_2
        : "",
  };
}

/** Same-origin proxy + normalized English address fields. */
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
    const primary =
      (await fromBigDataCloud(lat, lon)) || (await fromNominatim(lat, lon));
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
    });
  } catch {
    return NextResponse.json(
      { detail: "Geocoder request failed" },
      { status: 502 }
    );
  }
}
