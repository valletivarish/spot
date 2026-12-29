import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Spot",
    short_name: "Spot",
    description: "Plans, groups and new friends in your city, or someone to meet.",
    start_url: "/",
    display: "standalone",
    background_color: "#120d0c",
    theme_color: "#120d0c",
    icons: [
      { src: "/icons/192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/512.png", sizes: "512x512", type: "image/png" },
      { src: "/icons/maskable.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
