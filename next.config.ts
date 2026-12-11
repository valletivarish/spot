import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // isolated build dir per instance so a 2nd dev server (port 3001) never clobbers :3000
  distDir: process.env.SPOT_DIST_DIR || ".next",
  // The MongoDB driver is Node-only (native BSON addons); keep it out of the
  // bundler so it runs natively in Node route handlers / server components.
  serverExternalPackages: ["mongodb"],
  // native page transitions: screens slide by direction instead of popping in
  experimental: { viewTransition: true },
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "api.dicebear.com" },
      { protocol: "https", hostname: "images.unsplash.com" },
    ],
  },
};

export default nextConfig;
