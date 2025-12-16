import type { NextConfig } from "next";
import { withSentryConfig } from "@sentry/nextjs";

/**
 * Next.js Configuration
 *
 * Performance optimizations for UC-134:
 * - Bundle analyzer for size optimization
 * - Image optimization with Sharp
 * - Compression enabled
 * - Code splitting and tree shaking
 */

// Bundle analyzer (optional - enable with ANALYZE=true)
const withBundleAnalyzer = require("@next/bundle-analyzer")({
  enabled: process.env.ANALYZE === "true",
});

const nextConfig: NextConfig = {
  // Image optimization
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "avatars.githubusercontent.com",
      },
      {
        protocol: "https",
        hostname: "lh3.googleusercontent.com",
      },
      {
        protocol: "https",
        hostname: "media.licdn.com",
      },
    ],
    formats: ["image/avif", "image/webp"], // Modern formats for better compression
    deviceSizes: [640, 750, 828, 1080, 1200, 1920, 2048, 3840],
    imageSizes: [16, 32, 48, 64, 96, 128, 256, 384],
  },

  // Compression
  compress: true, // Enable gzip compression

  // Production optimization
  productionBrowserSourceMaps: false, // Disable source maps in production for smaller bundles

  // React optimization
  reactStrictMode: true, // Enable React strict mode for better error detection

  // Performance optimizations
  swcMinify: true, // Use SWC for faster minification

  // Experimental features for better performance
  experimental: {
    optimizePackageImports: ["lucide-react", "recharts", "date-fns"],
  },

  typescript: {
    // Skip type checking during builds
    ignoreBuildErrors: true,
  },
  eslint: {
    // Skip ESLint during builds (optional)
    ignoreDuringBuilds: true,
  },

  // Headers for better caching and security
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          {
            key: "X-DNS-Prefetch-Control",
            value: "on",
          },
        ],
      },
      {
        source: "/static/:path*",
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

// Sentry configuration options (UC-133)
const sentryWebpackPluginOptions = {
  silent: true, // Suppresses source map uploading logs during build
  org: "jobbuddy",
  project: "javascript-nextjs",
};

// Compose plugins: Bundle Analyzer → Sentry
const configWithPlugins = withSentryConfig(
  withBundleAnalyzer(nextConfig),
  sentryWebpackPluginOptions
);

export default configWithPlugins;
