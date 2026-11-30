import type { NextConfig } from "next";

/**
 * Next.js configuration supporting both static pages and server API routes
 * (e.g. /api/github/sync for admin & scheduled Vercel Cron sync).
 */
const nextConfig: NextConfig = {
  images: {
    unoptimized: true,
  },
  // Emits `/about/index.html` style paths for clean routing.
  trailingSlash: true,
  reactStrictMode: true,
};

export default nextConfig;
