import { NextRequest, NextResponse } from "next/server";

import { djangoOrigin } from "@/lib/djangoOrigin";

// Do not export `runtime` / `dynamic` — incompatible with nextConfig.cacheComponents
// APK finalize (assemble + metadata parse + store) can take a while on large builds.
export const maxDuration = 120;

function buildTarget(req: NextRequest, origin: string): string {
  // /api/proxy/api/restaurant/ → /api/restaurant/
  let path = req.nextUrl.pathname.replace(/^\/api\/proxy/, "");
  if (!path.startsWith("/")) path = `/${path}`;
  if (!path.endsWith("/")) path = `${path}/`;
  return `${origin}${path}${req.nextUrl.search}`;
}

async function proxy(req: NextRequest) {
  let origin: string;
  try {
    origin = djangoOrigin();
  } catch (error) {
    return NextResponse.json(
      {
        detail:
          error instanceof Error ? error.message : "DJANGO_ORIGIN is not set",
      },
      { status: 500, headers: { "x-foodies-proxy": "api-proxy" } }
    );
  }

  let target = buildTarget(req, origin);
  const method = req.method;

  const headers = new Headers();
  for (const key of [
    "content-type",
    "authorization",
    "accept",
    "x-restaurant-id",
  ]) {
    const value = req.headers.get(key);
    if (value) headers.set(key, value);
  }
  headers.set("accept-encoding", "identity");

  const body =
    method !== "GET" && method !== "HEAD" ? await req.arrayBuffer() : undefined;

  for (let hop = 0; hop < 5; hop++) {
    let upstream: Response;
    try {
      upstream = await fetch(target, {
        method,
        headers,
        body: method === "GET" || method === "HEAD" ? undefined : body,
        redirect: "manual",
        cache: "no-store",
      });
    } catch (error) {
      console.error("[api/proxy] upstream failed", target, error);
      return NextResponse.json(
        { detail: "Upstream API unreachable", target },
        { status: 502, headers: { "x-foodies-proxy": "api-proxy" } }
      );
    }

    if ([301, 302, 303, 307, 308].includes(upstream.status)) {
      const location = upstream.headers.get("location");
      if (!location) break;
      const resolved = new URL(location, origin);
      let nextPath = resolved.pathname;
      if (!nextPath.endsWith("/")) nextPath = `${nextPath}/`;
      target = `${origin}${nextPath}${resolved.search}`;
      continue;
    }

    const out = new Headers();
    const ct = upstream.headers.get("content-type");
    if (ct) out.set("content-type", ct);
    out.set("x-foodies-proxy", "api-proxy");

    return new NextResponse(await upstream.arrayBuffer(), {
      status: upstream.status,
      headers: out,
    });
  }

  return NextResponse.json(
    { detail: "Too many redirects from API", target },
    { status: 502, headers: { "x-foodies-proxy": "api-proxy" } }
  );
}

async function handle(req: NextRequest) {
  return proxy(req);
}

export const GET = handle;
export const POST = handle;
export const PUT = handle;
export const PATCH = handle;
export const DELETE = handle;
export const OPTIONS = handle;
