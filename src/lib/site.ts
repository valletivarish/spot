/** The address people reach Spot at. Set NEXT_PUBLIC_SITE_URL in production: link previews and the sitemap use it. */
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3100").replace(/\/+$/, "");
