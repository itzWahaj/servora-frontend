import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const DJANGO_ORIGIN = (
  process.env.DJANGO_ORIGIN || "http://187.53.140.138:8003"
).replace(/\/$/, "");

function buildTarget(req: NextRequest): string {
  // /backend/api/restaurant/ → /api/restaurant/
  let pathname = req.nextUrl.pathname.replace(/^\/backend/, "");
  if (!pathname.startsWith("/")) pathname = `/${pathname}`;
  // Django/DRF expect trailing slashes; POST redirects are unsafe in browsers
  if (!pathname.endsWith("/")) pathname = `${pathname}/`;
  return `${DJANGO_ORIGIN}${pathname}${req.nextUrl.search}`;
}

async function proxy(req: NextRequest) {
  const target = buildTarget(req);

  const headers = new Headers();
  for (const key of ["content-type", "authorization", "accept"]) {
    const value = req.headers.get(key);
    if (value) headers.set(key, value);
  }
  headers.set("accept-encoding", "identity");

  const init: RequestInit = {
    method: req.method,
    headers,
    // Follow on the server so Django Location: /api/... never hits the browser
    redirect: "follow",
    cache: "no-store",
  };

  if (req.method !== "GET" && req.method !== "HEAD") {
    init.body = await req.arrayBuffer();
  }

  let upstream: Response;
  try {
    upstream = await fetch(target, init);
  } catch (error) {
    console.error("[backend proxy] upstream failed", target, error);
    return NextResponse.json(
      { detail: "Upstream API unreachable", target },
      { status: 502 }
    );
  }

  const outHeaders = new Headers();
  const upstreamType = upstream.headers.get("content-type");
  if (upstreamType) outHeaders.set("content-type", upstreamType);

  return new NextResponse(await upstream.arrayBuffer(), {
    status: upstream.status,
    headers: outHeaders,
  });
}

type Ctx = { params: Promise<{ path: string[] }> };

async function handle(req: NextRequest, _ctx: Ctx) {
  return proxy(req);
}

export const GET = handle;
export const POST = handle;
export const PUT = handle;
export const PATCH = handle;
export const DELETE = handle;
export const OPTIONS = handle;
