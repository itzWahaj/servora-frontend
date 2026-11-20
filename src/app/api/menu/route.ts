import { NextRequest, NextResponse } from "next/server";

/**
 * Proxy to Django menu catalog so the admin UI can keep using /api/menu
 * while Postgres remains the source of truth.
 */
const DJANGO_ORIGIN = (
  process.env.DJANGO_ORIGIN || "http://187.53.140.138:8003"
).replace(/\/$/, "");
const CATALOG_URL = `${DJANGO_ORIGIN}/api/menu/categories/catalog/`;

function corsHeaders() {
  return {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET, PUT, POST, PATCH, DELETE, OPTIONS",
    "Access-Control-Allow-Headers":
      "Content-Type, Authorization, X-Restaurant-Id",
  };
}

function forwardAuth(req: NextRequest) {
  const headers: Record<string, string> = {
    Accept: "application/json",
  };
  const auth = req.headers.get("authorization");
  const restaurantId = req.headers.get("x-restaurant-id");
  if (auth) headers.Authorization = auth;
  if (restaurantId) headers["X-Restaurant-Id"] = restaurantId;
  return headers;
}

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: corsHeaders() });
}

export async function GET(request: NextRequest) {
  try {
    const restaurantId = request.headers.get("x-restaurant-id");
    const qs = new URLSearchParams({ all: "1" });
    if (restaurantId) qs.set("restaurant", restaurantId);
    const res = await fetch(`${CATALOG_URL}?${qs.toString()}`, {
      cache: "no-store",
      headers: forwardAuth(request),
    });
    const body = await res.text();
    return new NextResponse(body, {
      status: res.status,
      headers: {
        ...corsHeaders(),
        "Content-Type": "application/json",
      },
    });
  } catch (error) {
    console.error("Failed to load menu catalog from Django", error);
    return NextResponse.json(
      {
        error:
          "Django menu API unavailable. Check NEXT_PUBLIC_API_URL / VPS backend.",
      },
      { status: 502, headers: corsHeaders() }
    );
  }
}

export async function PUT(request: NextRequest) {
  try {
    const payload = await request.text();
    const headers = {
      ...forwardAuth(request),
      "Content-Type": "application/json",
    };
    const res = await fetch(CATALOG_URL, {
      method: "PUT",
      headers,
      body: payload,
    });
    const body = await res.text();
    return new NextResponse(body, {
      status: res.status,
      headers: {
        ...corsHeaders(),
        "Content-Type": "application/json",
      },
    });
  } catch (error) {
    console.error("Failed to save menu catalog to Django", error);
    return NextResponse.json(
      {
        error:
          "Django menu API unavailable. Check NEXT_PUBLIC_API_URL / VPS backend.",
      },
      { status: 502, headers: corsHeaders() }
    );
  }
}
