import { NextRequest, NextResponse } from "next/server";

import { djangoOrigin } from "@/lib/djangoOrigin";

async function proxyMedia(
  req: NextRequest,
  context: { params: Promise<{ path: string[] }> }
) {
  let origin: string;
  try {
    origin = djangoOrigin();
  } catch (error) {
    return NextResponse.json(
      {
        detail:
          error instanceof Error ? error.message : "DJANGO_ORIGIN is not set",
      },
      { status: 500 }
    );
  }

  const { path } = await context.params;
  const parts = (path || []).map((p) => encodeURIComponent(p)).join("/");
  const target = `${origin}/media/${parts}${req.nextUrl.search}`;

  try {
    const upstream = await fetch(target, {
      method: "GET",
      headers: { accept: "*/*", "accept-encoding": "identity" },
      cache: "force-cache",
      redirect: "follow",
    });

    if (!upstream.ok) {
      return NextResponse.json(
        { detail: "Media not found", target },
        { status: upstream.status === 404 ? 404 : 502 }
      );
    }

    const out = new Headers();
    const ct = upstream.headers.get("content-type");
    if (ct) out.set("content-type", ct);
    out.set("cache-control", "public, max-age=86400, stale-while-revalidate=604800");
    out.set("x-foodies-proxy", "media-proxy");

    return new NextResponse(await upstream.arrayBuffer(), {
      status: 200,
      headers: out,
    });
  } catch (error) {
    console.error("[api/media] upstream failed", target, error);
    return NextResponse.json(
      { detail: "Media upstream unreachable", target },
      { status: 502 }
    );
  }
}

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ path: string[] }> }
) {
  return proxyMedia(req, context);
}

export async function HEAD(
  req: NextRequest,
  context: { params: Promise<{ path: string[] }> }
) {
  return proxyMedia(req, context);
}
