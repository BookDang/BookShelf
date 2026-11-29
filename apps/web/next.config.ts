import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Self-contained server bundle for the VPS, run without Docker (overview section 13)
  output: "standalone",
};

export default nextConfig;
