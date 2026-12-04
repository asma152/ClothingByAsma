import type { NextConfig } from "next";

const supabaseImageUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  ? new URL(process.env.NEXT_PUBLIC_SUPABASE_URL)
  : null;

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  images: {
    remotePatterns: supabaseImageUrl
      ? [{
          protocol: supabaseImageUrl.protocol.slice(0, -1) as "http" | "https",
          hostname: supabaseImageUrl.hostname,
          port: supabaseImageUrl.port,
          pathname: "/storage/v1/object/**",
        }]
      : [],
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
