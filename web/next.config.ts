import type { NextConfig } from "next";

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

export default nextConfig;
