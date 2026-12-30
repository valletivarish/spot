import { cleanFilms, sharedFilms } from "@/lib/films";
import { postsFor, viewerOf } from "@/lib/audience";
import { audienceLabel } from "@/lib/audienceText";
import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { getDb } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { cleanId } from "@/lib/ids";
import { DEFAULT_CATEGORIES } from "@/lib/config";
import { datingAgeOf } from "@/lib/dating";
import { friendMap, friendsOf, mutualCount } from "@/lib/friends";
import { followId, followStatus, follows, tiesOf } from "@/lib/follows";
import { photoOf } from "@/lib/photos";
import { fieldLabel, kindLabel } from "@/lib/work";

const LABEL = new Map((DEFAULT_CATEGORIES as { id: string; label: string }[]).map((c) => [c.id, c.label]));

/** Someone's Friends profile. Never says anything about Dating. */
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const me = await getCurrentUser();
  if (!me?._id) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const id = cleanId((await params).id);
  if (!id) return NextResponse.json({ error: "not found" }, { status: 404 });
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
  const posts = await d
    .collection("posts")
    .find({ $and: [{ authorId: id, storyOnly: { $ne: true } }, postsFor(await viewerOf(d, me))] }, { projection: { text: 1, photo: 1, audience: 1, hasImage: { $gt: [{ $strLenCP: { $ifNull: ["$image", ""] } }, 0] } } })
    .sort({ createdAt: -1 })
    .limit(12)
    .toArray();
  return NextResponse.json({
    posts: posts.filter((p) => p.text || p.photo || p.hasImage).map((p) => ({ id: String(p._id), text: p.text ?? "", image: p.hasImage ? `/api/meet/posts/${p._id}/image` : (p.photo ?? null), audience: audienceLabel(p.audience) })),
    // private, and you're not a friend or an approved follower
    locked: !self && u.privacy === "private" && !ties.friends.has(id) && !ties.following.has(id),
    id,
    self,
    name: u.name,
    photo: photoOf(u),
    place: [u.neighborhood, u.city].filter(Boolean).join(", "),
    bio: u.bio ?? "",
    age: datingAgeOf(u), // the date of birth itself is never sent to anyone else
    private: u.privacy !== "public",
    work: [kindLabel(u.workKind), ...((u.fields as string[]) ?? []).map(fieldLabel)].filter(Boolean),
    interests: ((u.interests as string[]) ?? []).map((i) => LABEL.get(i) ?? i),
    films: cleanFilms(u.films),
    sharedFilms: self ? [] : sharedFilms(u.films, me.films),
    counts: { friends: theirFriends.get(id)?.size ?? 0, followers, following },
    mutual: mutualCount(ties.friends, theirFriends.get(id)),
    friend: status.get(id) ?? "none",
    follow: followStatus(mine),
    followsYou: ties.followers.has(id),
  });
}
