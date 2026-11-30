import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    formats: ["image/avif", "image/webp"],
  },
  async redirects() {
    // Skill pages moved to Explore.
    return [{ source: "/skills/:slug", destination: "/explore/:slug", permanent: true }];
  },
};

export default nextConfig;
