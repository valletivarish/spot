import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";

// The two public pages. Shared plans are for the people they're sent to, and are over in days.
export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: `${SITE_URL}/welcome`, priority: 1 },
    { url: `${SITE_URL}/advertise`, priority: 0.6 },
  ];
}
