import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/session";

// Forward place search (typeahead) via OpenStreetMap/Nominatim, biased to the
// user's area so hyperlocal venues surface first. Server-side to set a proper
// User-Agent and keep the provider swappable.
export async function GET(req: Request) {
  const me = await getCurrentUser();
  if (!me?._id) return NextResponse.json({ places: [] }, { status: 401 });
  const url = new URL(req.url);
  const q = (url.searchParams.get("q") ?? "").trim();
  if (q.length < 2) return NextResponse.json({ places: [] });

  const coords = (me.location as { coordinates?: number[] } | undefined)?.coordinates;
  let viewbox = "";
  if (coords && coords.length === 2) {
    const [lng, lat] = coords;
    const d = 0.18; // ~18km bias box around the user
    viewbox = `&viewbox=${lng - d},${lat - d},${lng + d},${lat + d}`;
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
      .filter((p) => p.name);
    return NextResponse.json({ places });
  } catch {
    return NextResponse.json({ places: [] }, { status: 200 });
  }
}
