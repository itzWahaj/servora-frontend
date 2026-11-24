import { NextRequest, NextResponse } from "next/server";

// Do not export `runtime` / `dynamic` — incompatible with nextConfig.cacheComponents
// APK finalize (assemble + metadata parse + store) can take a while on large builds.
export const maxDuration = 120;

const DJANGO_ORIGIN = (
  process.env.DJANGO_ORIGIN || "http://187.53.140.138:8003"
).replace(/\/$/, "");

function buildTarget(req: NextRequest): string {
  // /api/proxy/api/restaurant/ → /api/restaurant/
  let path = req.nextUrl.pathname.replace(/^\/api\/proxy/, "");
  if (!path.startsWith("/")) path = `/${path}`;
  if (!path.endsWith("/")) path = `${path}/`;
  return `${DJANGO_ORIGIN}${path}${req.nextUrl.search}`;
}

async function proxy(req: NextRequest) {
  let target = buildTarget(req);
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
        // Keep body on slash-redirect retries (POST login must not become empty)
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
      const resolved = new URL(location, DJANGO_ORIGIN);
      let nextPath = resolved.pathname;
      if (!nextPath.endsWith("/")) nextPath = `${nextPath}/`;
      target = `${DJANGO_ORIGIN}${nextPath}${resolved.search}`;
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
