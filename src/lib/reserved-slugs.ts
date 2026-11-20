/** Top-level paths that must never resolve as a restaurant guest site. */
export const RESERVED_APP_SLUGS = new Set([
  "login",
  "platform",
  "dashboard",
  "explore",
  "restaurants",
  "api",
  "r",
  "app",
  "_next",
  "favicon.ico",
  "robots.txt",
  "sitemap.xml",
]);

export function isReservedAppSlug(slug: string): boolean {
  return RESERVED_APP_SLUGS.has(slug.toLowerCase());
}
