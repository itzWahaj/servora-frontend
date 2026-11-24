import { NextRequest, NextResponse } from "next/server";

const DJANGO_ORIGIN = (
  process.env.DJANGO_ORIGIN || "http://187.53.140.138:8003"
).replace(/\/$/, "");

async function proxyMedia(
  req: NextRequest,
  context: { params: Promise<{ path: string[] }> }
) {
  const { path } = await context.params;
  const parts = (path || []).map((p) => encodeURIComponent(p)).join("/");
  const target = `${DJANGO_ORIGIN}/media/${parts}${req.nextUrl.search}`;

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
