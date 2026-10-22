import path from "path";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Pin the project root to this folder (there is another package-lock.json in C:\Users\HomePC).
  outputFileTracingRoot: path.join(__dirname),
};

export default nextConfig;
