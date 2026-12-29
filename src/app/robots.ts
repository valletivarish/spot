import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";

// Everything past sign-in redirects to /welcome, so there's nothing there to crawl.
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: ["/welcome", "/advertise", "/p/", "/img/"], disallow: ["/api/", "/meet", "/dating", "/chat/", "/plan-chat/", "/vibe/", "/settings", "/onboarding", "/founder", "/business"] },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
