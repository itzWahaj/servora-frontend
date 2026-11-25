import { NextRequest, NextResponse } from "next/server";

export const maxDuration = 15;

/** Same-origin proxy — Nominatim blocks browser CORS. */
export async function GET(req: NextRequest) {
  const lat = req.nextUrl.searchParams.get("lat");
  const lon = req.nextUrl.searchParams.get("lon");
  if (!lat || !lon) {
    return NextResponse.json(
      { detail: "lat and lon are required" },
      { status: 400 }
    );
  }

  const url = new URL("https://nominatim.openstreetmap.org/reverse");
  url.searchParams.set("format", "jsonv2");
  url.searchParams.set("lat", lat);
  url.searchParams.set("lon", lon);
  // City / suburb level — house-level zoom often mis-tags PK districts
  url.searchParams.set("zoom", "16");
  url.searchParams.set("addressdetails", "1");

  try {
    const upstream = await fetch(url.toString(), {
      headers: {
        Accept: "application/json",
        "Accept-Language": "en",
        "User-Agent": "FoodiesLoungeAdmin/1.0 (order-fulfillment)",
      },
      cache: "no-store",
    });
    if (!upstream.ok) {
      return NextResponse.json(
        { detail: "Geocoder unavailable" },
        { status: 502 }
      );
    }
    const data = await upstream.json();
    return NextResponse.json(data);
  } catch {
    return NextResponse.json(
      { detail: "Geocoder request failed" },
      { status: 502 }
    );
  }
}
