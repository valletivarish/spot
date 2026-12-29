import type { NextConfig } from "next";

const prod = process.env.NODE_ENV === "production";

const csp = [
  "default-src 'self'",
  // Next's own boot scripts are inline, and a nonce would force every page to render per request. React needs eval in dev only.
  `script-src 'self' 'unsafe-inline'${prod ? "" : " 'unsafe-eval'"}`,
  "style-src 'self' 'unsafe-inline'", // style={} and framer-motion
  "img-src 'self' data: blob: https://images.unsplash.com", // initials, photo cropping, covers.ts
  "font-src 'self'", // next/font hosts them here
  `connect-src 'self' https://basemaps.cartocdn.com https://*.basemaps.cartocdn.com${prod ? "" : " ws:"}`, // map style, tiles, labels; hot reload
  "worker-src 'self' blob:", // maplibre starts its worker from a blob
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: csp },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "DENY" },
  // calls use the camera and microphone, plans and check-in use location; nothing else is needed
  { key: "Permissions-Policy", value: "camera=(self), microphone=(self), geolocation=(self), payment=(), usb=()" },
  ...(prod ? [{ key: "Strict-Transport-Security", value: "max-age=63072000" }] : []),
];

const nextConfig: NextConfig = {
  // isolated build dir per instance so a 2nd dev server (port 3001) never clobbers :3000
  distDir: process.env.SPOT_DIST_DIR || ".next",
  // The MongoDB driver is Node-only (native BSON addons); keep it out of the
  // bundler so it runs natively in Node route handlers / server components.
  serverExternalPackages: ["mongodb"],
  // proxyClientMaxBodySize: same as the biggest upload in src/proxy.ts, for bodies that don't say how long they are
  experimental: { proxyClientMaxBodySize: 6_000_000 },
  images: { unoptimized: true }, // plain <img> everywhere, so the resize endpoint stays off
  poweredByHeader: false,
  headers: async () => [
    { source: "/:path*", headers: securityHeaders },
    // covers and portraits: a changed picture gets a new file name
    { source: "/img/:path*", headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }] },
  ],
};

export default nextConfig;
