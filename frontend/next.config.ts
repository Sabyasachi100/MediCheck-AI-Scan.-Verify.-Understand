import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  distDir: ".build",
  typescript: {
    ignoreBuildErrors: false,
  },
  experimental: {
    cpus: 1,
  },
};

export default nextConfig;
