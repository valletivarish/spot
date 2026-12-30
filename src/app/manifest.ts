import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Spot",
    short_name: "Spot",
    description: "Plans, groups and new friends around you, wherever you are in India.",
    start_url: "/",
    display: "standalone",
    background_color: "#eef2ee",
    theme_color: "#eef2ee",
    icons: [
      { src: "/icons/192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/512.png", sizes: "512x512", type: "image/png" },
      { src: "/icons/maskable.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
