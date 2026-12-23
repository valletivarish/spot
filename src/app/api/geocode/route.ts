import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/session";

// Reverse geocode via OpenStreetMap/Nominatim, which has accurate Indian
// neighborhood (suburb) names. BigDataCloud was too coarse (it returned the
// broad settlement, e.g. "Maratpalli" instead of "Sitaphalmandi").
// Server-side so we can send a proper identifier and swap providers later.
export async function GET(req: Request) {
  if (!(await getCurrentUser())?._id) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const url = new URL(req.url);
  const lat = Number(url.searchParams.get("lat"));
  const lng = Number(url.searchParams.get("lng"));
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180)
    return NextResponse.json({ error: "lat/lng required" }, { status: 400 });

  try {
    const q = new URLSearchParams({ lat: lat.toFixed(5), lon: lng.toFixed(5), format: "json", zoom: "16", addressdetails: "1" });
    const r = await fetch(
      `https://nominatim.openstreetmap.org/reverse?${q}`,
      { headers: { "User-Agent": "Spot/1.0 (hyperlocal community app)" }, cache: "no-store" }
    );
    const d = await r.json();
    const a = d.address ?? {};
    const neighborhood =
      a.suburb || a.neighbourhood || a.quarter || a.city_district || a.village || a.town || a.city || "";
    const city = a.city || a.town || a.municipality || a.state_district || a.state || "";
    return NextResponse.json({ neighborhood, city });
  } catch {
    return NextResponse.json({ neighborhood: "", city: "" }, { status: 200 });
  }
}
