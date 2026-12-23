import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { getDb } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { DEFAULT_CATEGORIES } from "@/lib/config";
import { datingAgeOf } from "@/lib/dating";
import { shownDob } from "@/lib/dob";
import { friendMap, friendsOf, mutualCount } from "@/lib/friends";
import { followId, followStatus, follows, tiesOf } from "@/lib/follows";
import { photoOf } from "@/lib/photos";
import { fieldLabel, kindLabel } from "@/lib/work";

const LABEL = new Map((DEFAULT_CATEGORIES as { id: string; label: string }[]).map((c) => [c.id, c.label]));

/** Someone's Friends profile. Never says anything about Dating. */
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const me = await getCurrentUser();
  if (!me?._id) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const { id } = await params;
  if (!ObjectId.isValid(id)) return NextResponse.json({ error: "not found" }, { status: 404 });
  const d = await getDb();
  const u = await d.collection("users").findOne({ _id: new ObjectId(id) });
  const ties = await tiesOf(d, me);
  if (!u?.name || ties.hidden.has(id)) return NextResponse.json({ error: "not found" }, { status: 404 });
  const self = id === ties.me;
  const [mine, status, theirFriends, followers, following] = await Promise.all([
    follows(d).findOne({ _id: followId(ties.me, id) }),
    friendMap(d, ties.me),
    friendsOf(d, [id]),
    follows(d).countDocuments({ to: id, status: "accepted" }),
    follows(d).countDocuments({ from: id, status: "accepted" }),
  ]);
  return NextResponse.json({
    id,
    self,
    name: u.name,
    photo: photoOf(u),
    place: [u.neighborhood, u.city].filter(Boolean).join(", "),
    bio: u.bio ?? "",
    age: datingAgeOf(u),
    dob: shownDob(u), // public accounts only
    private: u.privacy !== "public",
    work: [kindLabel(u.workKind), ...((u.fields as string[]) ?? []).map(fieldLabel)].filter(Boolean),
    interests: ((u.interests as string[]) ?? []).map((i) => LABEL.get(i) ?? i),
    counts: { friends: theirFriends.get(id)?.size ?? 0, followers, following },
    mutual: mutualCount(ties.friends, theirFriends.get(id)),
    friend: status.get(id) ?? "none",
    follow: followStatus(mine),
    followsYou: ties.followers.has(id),
  });
}
