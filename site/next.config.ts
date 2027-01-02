import type { NextConfig } from "next";

// Every page is static, so the starter's cacheComponents option is left off.
// With it on, Next.js hides old pages instead of removing them, which can
// leave canvas and timer code running.
const nextConfig: NextConfig = {
  // 90 is for the map on Goals. Everything else uses 75.
  images: { qualities: [75, 90] },
  experimental: {
    // Each language has its own <html>, so the "not found" page needs its own
    // file too: app/global-not-found.tsx.
    globalNotFound: true,
  },
};

export default nextConfig;
