import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { getDb } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { placeName, toPoint } from "@/lib/geo";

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
  if (b.city && typeof b.city === "string") set.city = b.city.slice(0, 80);
  // keep the old name rather than overwrite it with nothing
  if (placeName(b.neighborhood)) set.neighborhood = placeName(b.neighborhood).slice(0, 80);

  const d = await getDb();
  await d.collection("users").updateOne({ _id: new ObjectId(String(me._id)) }, { $set: set });
  return NextResponse.json({ ok: true, city: set.city ?? me.city, neighborhood: set.neighborhood ?? me.neighborhood });
}
