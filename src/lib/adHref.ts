/** Where an ad goes. Ads without their own link open the business on Maps, never the app's root. */
type Doc = Record<string, unknown>;
export function adHref(ad: Doc, biz?: Doc | null): string {
  const own = typeof ad.ctaHref === "string" ? ad.ctaHref.trim() : "";
  if (own && own !== "/") return own;
  const q = [biz?.name, biz?.neighborhood, biz?.city].filter((x) => typeof x === "string" && x).join(" ");
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q || "restaurants near me")}`;
}
