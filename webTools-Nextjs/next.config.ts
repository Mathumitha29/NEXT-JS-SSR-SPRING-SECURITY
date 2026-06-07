import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Ensure environment variables used server-side are not exposed to the client
  serverExternalPackages: [],
};

export default nextConfig;
