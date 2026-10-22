import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const DJANGO_ORIGIN = (
  process.env.DJANGO_ORIGIN || "http://187.53.140.138:8003"
).replace(/\/$/, "");

function djangoUrl(pathname: string, search: string): string {
  let path = pathname.replace(/^\/backend/, "");
  if (!path.startsWith("/")) path = `/${path}`;
  if (!path.endsWith("/")) path = `${path}/`;
  return `${DJANGO_ORIGIN}${path}${search}`;
}

async function proxy(req: NextRequest) {
  let target = djangoUrl(req.nextUrl.pathname, req.nextUrl.search);

  const headers = new Headers();
  for (const key of ["content-type", "authorization", "accept"]) {
    const value = req.headers.get(key);
    if (value) headers.set(key, value);
  }
  headers.set("accept-encoding", "identity");

  const method = req.method;
  const body =
    method !== "GET" && method !== "HEAD" ? await req.arrayBuffer() : undefined;

  // Manually follow redirects against Django origin (never leak Location: /api/... to browser)
  for (let i = 0; i < 5; i++) {
    let upstream: Response;
    try {
      upstream = await fetch(target, {
        method,
        headers,
        body: i === 0 ? body : method === "GET" || method === "HEAD" ? undefined : body,
        redirect: "manual",
        cache: "no-store",
      });
    } catch (error) {
      console.error("[backend proxy] upstream failed", target, error);
      return NextResponse.json(
        { detail: "Upstream API unreachable", target },
        { status: 502, headers: { "x-foodies-proxy": "1" } }
      );
    }

    if ([301, 302, 303, 307, 308].includes(upstream.status)) {
      const location = upstream.headers.get("location");
      if (!location) break;
      // Resolve relative Location against Django, not against Vercel
      const nextUrl = new URL(location, DJANGO_ORIGIN);
      // Stay on Django host only
      target = `${DJANGO_ORIGIN}${nextUrl.pathname}${nextUrl.search}`;
      if (!target.endsWith("/") && !nextUrl.pathname.includes(".")) {
        target = `${DJANGO_ORIGIN}${nextUrl.pathname}/${nextUrl.search}`;
      }
      // After 301/302, browsers convert POST→GET; match that for safety on 301/302/303
      if ([301, 302, 303].includes(upstream.status) && method !== "GET" && method !== "HEAD") {
        // Keep method for JWT POST — only re-hit same-style path
        // If redirect is slash-only, retry POST to slashed URL
      }
      continue;
    }

    const outHeaders = new Headers();
    const upstreamType = upstream.headers.get("content-type");
    if (upstreamType) outHeaders.set("content-type", upstreamType);
    outHeaders.set("x-foodies-proxy", "1");

    return new NextResponse(await upstream.arrayBuffer(), {
      status: upstream.status,
      headers: outHeaders,
    });
  }

  return NextResponse.json(
    { detail: "Too many redirects from API", target },
    { status: 502, headers: { "x-foodies-proxy": "1" } }
  );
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
