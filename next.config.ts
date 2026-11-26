import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  experimental: {
    agentUpgrade: "security",
  },
  cacheComponents: true,
  partialPrefetching: true,
  // Keep Django trailing slashes — browser POSTs must not get Vercel 308 strips
  skipTrailingSlashRedirect: true,
  async redirects() {
    return [
      {
        source: "/r/:slug",
        destination: "/:slug",
        permanent: true,
      },
      {
        source: "/restaurants/:slug",
        destination: "/:slug",
        permanent: true,
      },
      {
        source: "/dashboard/platform",
        destination: "/platform",
        permanent: true,
      },
      {
        source: "/dashboard/platform/:path*",
        destination: "/platform/:path*",
        permanent: true,
      },
      {
        source: "/:slug/order",
        destination: "/:slug/menu",
        permanent: true,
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
      {
        protocol: "http",
        hostname: "187.53.140.138",
        port: "8003",
        pathname: "/media/**",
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
