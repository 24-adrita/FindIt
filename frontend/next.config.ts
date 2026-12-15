import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  output: "standalone",
  allowedDevOrigins: [
    "ais-dev-lfw4jnpwgenmusniawu3xc-857578364041.asia-east1.run.app",
    "ais-pre-lfw4jnpwgenmusniawu3xc-857578364041.asia-east1.run.app",
    "**.asia-east1.run.app",
    "**.run.app",
    "**.aistudio.google.com",
    "**.googleusercontent.com",
    "localhost",
    "127.0.0.1",
  ],
  images: {
    unoptimized: true,
  },
  experimental: {
    agentUpgrade: false,
  },
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
