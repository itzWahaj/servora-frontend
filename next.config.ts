import type { NextConfig } from "next";

type RemotePattern = {
  protocol?: "http" | "https";
  hostname: string;
  port?: string;
  pathname?: string;
};

function djangoMediaPatterns(): RemotePattern[] {
  const raw = (
    process.env.NEXT_PUBLIC_DJANGO_ORIGIN ||
    process.env.DJANGO_ORIGIN ||
    ""
  ).trim();
  if (!raw) return [];
  try {
    const u = new URL(raw);
    const protocol = u.protocol.replace(":", "") as "http" | "https";
    if (protocol !== "http" && protocol !== "https") return [];
    const pattern: RemotePattern = {
      protocol,
      hostname: u.hostname,
      pathname: "/media/**",
    };
    if (u.port) pattern.port = u.port;
    return [pattern];
  } catch {
    return [];
  }
}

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
      ...djangoMediaPatterns(),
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
