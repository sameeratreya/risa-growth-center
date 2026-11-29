import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  outputFileTracingIncludes: { "/**": ["./db/seed.sql"] },
  serverExternalPackages: ["postgres"],
};

export default nextConfig;
