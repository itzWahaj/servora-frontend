/**
 * Django API origin for server routes and media rewriting.
 * Must come from env — never hardcode a VPS IP in source.
 */
export function djangoOrigin(): string {
  const raw = (
    process.env.NEXT_PUBLIC_DJANGO_ORIGIN ||
    process.env.DJANGO_ORIGIN ||
    ""
  ).trim();
  if (!raw) {
    throw new Error(
      "DJANGO_ORIGIN (or NEXT_PUBLIC_DJANGO_ORIGIN) is not set. " +
        "Point it at your API, preferably https://api.your-domain.com"
    );
  }
  return raw.replace(/\/$/, "");
}

/** Soft read for client media rewriting when env may be absent at build. */
export function djangoOriginOrEmpty(): string {
  try {
    return djangoOrigin();
  } catch {
    return "";
  }
}
