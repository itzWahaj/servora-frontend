/**
 * Rewrite backend media URLs so HTTPS admin (Vercel) can load them.
 * Browsers block http://… images on https:// pages (mixed content).
 */

const DJANGO_ORIGIN = (
  process.env.NEXT_PUBLIC_DJANGO_ORIGIN ||
  process.env.DJANGO_ORIGIN ||
  "http://187.53.140.138:8003"
).replace(/\/$/, "");

/** Known public API origins that serve /media/ over HTTP */
const MEDIA_ORIGINS = [
  DJANGO_ORIGIN,
  "http://187.53.140.138:8003",
  "https://187.53.140.138:8003",
].map((o) => o.replace(/\/$/, ""));

/**
 * Convert an absolute or relative media URL into a same-origin path
 * that the Next media proxy can fetch from Django.
 */
export function mediaUrl(url: string | null | undefined): string {
  const raw = (url || "").trim();
  if (!raw) return "";

  // Already proxied or a local public asset
  if (
    raw.startsWith("/api/media/") ||
    raw.startsWith("/logo") ||
    raw.startsWith("data:") ||
    raw.startsWith("blob:")
  ) {
    return raw;
  }

  // Relative /media/...
  if (raw.startsWith("/media/")) {
    return `/api/media/${raw.slice("/media/".length)}`;
  }

  try {
    const u = new URL(raw);
    const origin = u.origin.replace(/\/$/, "");
    if (
      MEDIA_ORIGINS.includes(origin) &&
      u.pathname.startsWith("/media/")
    ) {
      return `/api/media/${u.pathname.slice("/media/".length)}${u.search}`;
    }
    // Any http(s) URL that looks like our media path
    if (u.pathname.includes("/media/")) {
      const idx = u.pathname.indexOf("/media/");
      return `/api/media/${u.pathname.slice(idx + "/media/".length)}${u.search}`;
    }
  } catch {
    /* not a URL */
  }

  return raw;
}
