import type { NextConfig } from "next";

/**
 * Next.js configuration for the web workspace.
 * `transpilePackages` keeps shared workspace components easy to consume during local development.
 */
const nextConfig: NextConfig = {
  transpilePackages: ["@repo/ui"],
};

export default nextConfig;
