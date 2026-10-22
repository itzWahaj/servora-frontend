import { NextRequest, NextResponse } from "next/server";

/**
 * Proxy to Django menu catalog so the admin UI can keep using /api/menu
 * while Postgres remains the source of truth.
 */
// Server routes must hit Django directly (relative /backend rewrites are browser-only).
const DJANGO_ORIGIN = (
  process.env.DJANGO_ORIGIN || "http://187.53.140.138:8003"
).replace(/\/$/, "");
const CATALOG_URL = `${DJANGO_ORIGIN}/api/menu/categories/catalog/`;

function corsHeaders() {
  return {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET, PUT, POST, PATCH, DELETE, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization",
  };
}

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: corsHeaders() });
}

export async function GET() {
  try {
    const res = await fetch(`${CATALOG_URL}?all=1`, {
      cache: "no-store",
      headers: { Accept: "application/json" },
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
    const res = await fetch(CATALOG_URL, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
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
