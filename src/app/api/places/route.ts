import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { allow, tooMany } from "@/lib/rateLimit";
import { getCurrentUser } from "@/lib/session";
import { distanceKm, latLngOf } from "@/lib/geo";

// Forward place search (typeahead) via OpenStreetMap/Nominatim, biased to the
// user's area so hyperlocal venues surface first. Server-side to set a proper
// User-Agent and keep the provider swappable.
export async function GET(req: Request) {
  const me = await getCurrentUser();
  if (!me?._id) return NextResponse.json({ places: [] }, { status: 401 });
  const url = new URL(req.url);
  const q = (url.searchParams.get("q") ?? "").trim().slice(0, 100);
  if (q.length < 2) return NextResponse.json({ places: [] });
  if (!(await allow(await getDb(), `places:${me._id}`, 90, 60))) return tooMany("That's a lot of searches. Try again in a minute.");

  const here = latLngOf(me.location);
  let viewbox = "";
  if (here) {
    // ~20 km bias box around the user's point rounded to 0.1 degree, so OpenStreetMap never learns where they are
    const edge = (x: number, by: number) => (Math.round(x * 10) / 10 + by).toFixed(1);
    viewbox = `&viewbox=${edge(here.lng, -0.2)},${edge(here.lat, -0.2)},${edge(here.lng, 0.2)},${edge(here.lat, 0.2)}`;
  }

  try {
    const r = await fetch(
      `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(q)}&format=jsonv2&addressdetails=1&limit=6&countrycodes=in${viewbox}`,
      { headers: { "User-Agent": "Spot/1.0 (hyperlocal community app)" }, cache: "no-store" }
    );
    const arr = await r.json();
    const places = (Array.isArray(arr) ? arr : [])
      .map((p: Record<string, unknown>) => {
        const a = (p.address as Record<string, string>) ?? {};
        const display = String(p.display_name ?? "");
        const name = String(p.name || display.split(",")[0] || "").trim();
        const area = a.suburb || a.neighbourhood || a.quarter || a.city_district || a.city || a.town || a.village || "";
        const city = a.city || a.town || a.state_district || "";
        const address = [area, city].filter(Boolean).filter((v, i, arr2) => arr2.indexOf(v) === i).join(", ");
        return { name, address, lat: Number(p.lat), lng: Number(p.lon) };
      })
      .filter((p) => p.name)
      // nearest first, worked out here because the box we sent is only rough. Only the 6 best matches are asked for,
      // so a far place typed by name is never pushed out by weaker matches nearby
      .sort((a, b) => (distanceKm(here, a) ?? 0) - (distanceKm(here, b) ?? 0));
    return NextResponse.json({ places });
  } catch {
    return NextResponse.json({ places: [] }, { status: 200 });
  }
}
