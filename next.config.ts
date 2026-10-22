import type { NextConfig } from "next";

/** Live Django API on the VPS (HTTP). Browser talks to same-origin /backend/* over HTTPS. */
const DJANGO_ORIGIN =
  process.env.DJANGO_ORIGIN || "http://187.53.140.138:8003";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  // Keep Django trailing slashes — Vercel 308 strip breaks POST /auth/jwt/create/
  skipTrailingSlashRedirect: true,
  async rewrites() {
    return [
      {
        source: "/backend/:path*",
        destination: `${DJANGO_ORIGIN}/:path*`,
      },
    ];
  },
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "images.unsplash.com",
      },
      {
        protocol: "https",
        hostname: "res.cloudinary.com",
      },
      {
        protocol: "https",
        hostname: "assets.aceternity.com",
      },
      {
        protocol: "https",
        hostname: "www.aceternity.com",
      },
    ],
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
