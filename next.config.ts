import net from "node:net";
import type { NextConfig } from "next";

// Node abandons a connection attempt after 250 ms, too short for slow networks: resizing a remote photo then fails with a 500.
net.setDefaultAutoSelectFamilyAttemptTimeout(2500);

const nextConfig: NextConfig = {
  allowedDevOrigins: ["192.168.1.15", "192.168.100.25"],
  devIndicators: false,
  compress: true,
  poweredByHeader: false,

  // Enable experimental features for better optimization
  experimental: {
    optimizePackageImports: ["@radix-ui"],
  },

  // Turbopack configuration for code splitting and optimization
  turbopack: {
    resolveAlias: {
      "@": "./src",
    },
  },

  // Image optimization configuration
  images: {
    // Few sizes on purpose: each combination counts towards the host's monthly resizing allowance.
    // Uploads get a new file name every time, so a resized copy can be kept for a month.
    formats: ["image/avif", "image/webp"],
    minimumCacheTTL: 2678400,
    deviceSizes: [640, 828, 1200, 1920],
    imageSizes: [96, 192, 384],
    remotePatterns: [
      {
        protocol: "https",
        hostname: "**.supabase.co",
        pathname: "/storage/v1/object/public/**",
      },
      {
        protocol: "https",
        hostname: "res.cloudinary.com",
        pathname: "/**",
      },
    ],
  },

  // Optimize production builds
  productionBrowserSourceMaps: false,

  // SWC configuration for minification and optimization
  compiler: {
    // Remove console logs in production
    removeConsole: process.env.NODE_ENV === "production",
  },

  // Redirects for merged admin analytics routes
  async redirects() {
    return [
      {
        source: "/admin/reports",
        destination: "/admin/analytics",
        permanent: true,
      },
      {
        source: "/admin/analytics/overview",
        destination: "/admin/analytics",
        permanent: true,
      },
    ];
  },

  // Headers for better performance and caching
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=31536000, immutable",
          },
        ],
        has: [{ type: "query", key: "v" }],
      },
      {
        source: "/fonts/:path*",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=31536000, immutable",
          },
        ],
      },
    ];
  },
};

export default nextConfig;
