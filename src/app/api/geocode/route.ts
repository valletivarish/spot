import { NextResponse } from "next/server";

// Reverse geocode via OpenStreetMap/Nominatim, which has accurate Indian
// neighborhood (suburb) names. BigDataCloud was too coarse (it returned the
// broad settlement, e.g. "Maratpalli" instead of "Sitaphalmandi").
// Server-side so we can send a proper identifier and swap providers later.
export async function GET(req: Request) {
  const url = new URL(req.url);
  const lat = url.searchParams.get("lat");
  const lng = url.searchParams.get("lng");
  if (!lat || !lng) return NextResponse.json({ error: "lat/lng required" }, { status: 400 });

  try {
    const r = await fetch(
      `https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lng}&format=json&zoom=16&addressdetails=1`,
      { headers: { "User-Agent": "Spot/1.0 (hyperlocal community app)" }, cache: "no-store" }
    );
    const d = await r.json();
    const a = d.address ?? {};
    const neighborhood =
      a.suburb || a.neighbourhood || a.quarter || a.city_district || a.village || a.town || a.city || "Nearby";
    const city = a.city || a.town || a.municipality || a.state_district || a.state || "";
    return NextResponse.json({ neighborhood, city });
  } catch {
    return NextResponse.json({ neighborhood: "", city: "" }, { status: 200 });
  }
}
