import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */

  cacheComponents: false,
  partialPrefetching: false,

  // Necesar pentru @react-pdf/renderer în App Router
  serverExternalPackages: ["@react-pdf/renderer"],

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