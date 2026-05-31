import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The MongoDB driver is Node-only (native BSON addons); keep it out of the
  // bundler so it runs natively in Node route handlers / server components.
  serverExternalPackages: ["mongodb"],
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "api.dicebear.com" },
      { protocol: "https", hostname: "images.unsplash.com" },
      { protocol: "https", hostname: "picsum.photos" },
    ],
  },
};

export default nextConfig;
