import type { NextConfig } from "next";
import { withSentryConfig } from "@sentry/nextjs";

const nextConfig: NextConfig = {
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
  },

  typescript: {
    // Skip type checking during builds
    ignoreBuildErrors: true,
  },
  eslint: {
    // Skip ESLint during builds (optional)
    ignoreDuringBuilds: true,
  },
};

// Sentry configuration options (UC-133)
const sentryWebpackPluginOptions = {
  silent: true, // Suppresses source map uploading logs during build
  org: "jobbuddy",
  project: "javascript-nextjs",
};

export default withSentryConfig(nextConfig, sentryWebpackPluginOptions);
