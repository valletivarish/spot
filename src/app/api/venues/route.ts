import { db } from "@/lib/collections";
import { json } from "@/lib/api";

export async function GET() {
  const cols = await db();
  const docs = await cols.venues.find({}).limit(50).toArray();
  return json({
    venues: docs.map((v) => ({
      id: v._id!.toString(),
      name: v.name,
      type: v.type,
      neighborhood: v.neighborhood,
      lng: v.location?.coordinates?.[0],
      lat: v.location?.coordinates?.[1],
    })),
  });
}
