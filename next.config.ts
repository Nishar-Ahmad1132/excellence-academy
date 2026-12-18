import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ["@electric-sql/pglite", "pg", "bcryptjs", "exceljs"],
  images: {
    unoptimized: true,
  },
  outputFileTracingIncludes: {
    "/**": ["./supabase/migrations/001_initial_schema.sql"],
  },
  outputFileTracingExcludes: {
    "/**": ["./.data/**/*"],
  },
  experimental: {
    cpus: 1,
    staticGenerationMaxConcurrency: 2,
    staticGenerationMinPagesPerWorker: 100,
    webpackMemoryOptimizations: true,
  },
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
