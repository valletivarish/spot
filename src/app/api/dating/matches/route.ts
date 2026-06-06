import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { getDb } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { hashString } from "@/lib/utils";
import { portraitFor } from "@/lib/photos";

export async function GET() {
  const me = await getCurrentUser();
  if (!me?._id) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const d = await getDb();
  const myId = String(me._id);

  const matches = await d.collection("datingMatches").find({ pair: myId }).sort({ createdAt: -1 }).toArray();
  const otherIds = matches.map((m) => (m.pair as string[]).find((p) => p !== myId)).filter(Boolean) as string[];

  const likedMe = await d.collection("datingLikes").countDocuments({ toId: myId });

  if (otherIds.length === 0) return NextResponse.json({ matches: [], likedMeCount: likedMe });

  const users = await d
    .collection("users")
    .find({ _id: { $in: otherIds.map((o) => new ObjectId(o)) } })
    .toArray();
  const byId = new Map(users.map((u) => [String(u._id), u]));

  const out = matches
    .map((m) => {
      const oid = (m.pair as string[]).find((p) => p !== myId)!;
      const u = byId.get(oid);
      if (!u) return null;
      const seed = u.avatarSeed ?? oid;
      return {
        id: oid,
        name: u.name as string,
        age: typeof u.age === "number" ? u.age : 22 + (hashString(seed) % 13),
        neighborhood: (u.neighborhood as string) ?? "Nearby",
        photo: portraitFor(seed, u.gender as string),
        matchedAt: m.createdAt,
      };
    })
    .filter(Boolean);

  return NextResponse.json({ matches: out, likedMeCount: likedMe });
}
