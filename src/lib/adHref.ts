/** A link we'd send people to, tidied, or null: https only, a real host, and no "https://bank.com@evil.com" tricks. */
export function httpsUrl(x: unknown): string | null {
  const u = typeof x === "string" && URL.canParse(x.trim()) ? new URL(x.trim()) : null; // URL.parse needs Node 22
  return u?.protocol === "https:" && u.hostname.includes(".") && !u.username && !u.password ? u.href : null;
}

type Doc = Record<string, unknown>;
/** Where an ad goes. Ads without their own link open the business on Maps, never the app's root. */
export function adHref(ad: Doc, biz?: Doc | null): string {
  const own = httpsUrl(ad.ctaHref);
  if (own) return own;
  const q = [biz?.name, biz?.neighborhood, biz?.city].filter((x) => typeof x === "string" && x).join(" ");
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q || "restaurants near me")}`;
}
