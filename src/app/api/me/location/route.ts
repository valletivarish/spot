import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { getDb } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { cityNear, nearestNeighborhood, placeName, toPoint } from "@/lib/geo";
import { canonicalCity } from "@/lib/cities";

export async function POST(req: Request) {
  const me = await getCurrentUser();
  if (!me?._id) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const b = await req.json().catch(() => ({}));
  const lat = Number(b.lat);
  const lng = Number(b.lng);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
    return NextResponse.json({ error: "lat/lng required" }, { status: 400 });
  }
  if (Math.abs(lat) > 90 || Math.abs(lng) > 180) return NextResponse.json({ error: "lat/lng out of range" }, { status: 400 });
  // GeoJSON, like every other location in the app ({ lat, lng } was read back the wrong way round)
  const set: Record<string, unknown> = { location: toPoint({ lat, lng }) };
  // a launch city is named from the coordinates (maps say "Bangalore", "Gurugram", "Rangareddy"); elsewhere, the given name
  const city = cityNear({ lat, lng })?.name ?? canonicalCity(b.city);
  if (city) set.city = city;
  if (b.neighborhood === undefined) {
    // only a city was picked, so these are its middle: naming an area would be a guess
    set.neighborhood = "";
  } else {
    // keep the old name rather than overwrite it with nothing
    const area = placeName(b.neighborhood) || nearestNeighborhood({ lat, lng })?.name || "";
    if (area) set.neighborhood = area.slice(0, 80);
  }

  const d = await getDb();
  await d.collection("users").updateOne({ _id: new ObjectId(String(me._id)) }, { $set: set });
  return NextResponse.json({ ok: true, city: set.city ?? me.city, neighborhood: set.neighborhood ?? me.neighborhood });
}
