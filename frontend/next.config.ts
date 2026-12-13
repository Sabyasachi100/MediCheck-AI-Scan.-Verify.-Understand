import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  ...(process.platform === "win32" && process.env.NODE_ENV === "development"
    ? { distDir: ".build" }
    : {}),
  typescript: {
    ignoreBuildErrors: false,
  },
  experimental: {
    cpus: 1,
  },
};

export default nextConfig;
