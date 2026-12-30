import type { Talk } from "./adda";
import { ObjectId, type Db, type Document } from "mongodb";
import { audienceLabel } from "./audienceText";
import { FACE_FIELDS, photoOf } from "./photos";

/** One shape for a post wherever it is sent: the Home feed and a single post (GET /api/meet/posts/[id]) both use these. */

export function ago(d?: Date | string) {
  if (!d) return "now";
  const mins = Math.floor((Date.now() - new Date(d).getTime()) / 60000);
  if (mins < 1) return "now";
  if (mins < 60) return `${mins}m`;
  const h = Math.floor(mins / 60);
  if (h < 24) return `${h}h`;
  return `${Math.floor(h / 24)}d`;
}

/** The $project stage for a post: counts and flags come from the row, so the photo's bytes are never loaded. */
export const feedProject = (myId: string): Document => ({
  authorId: 1, kind: 1, text: 1, moment: 1, photo: 1, venue: 1, neighborhood: 1, createdAt: 1, poll: 1, commentCount: 1, audience: 1, talk: 1,
  hasImage: { $gt: [{ $strLenCP: { $ifNull: ["$image", ""] } }, 0] },
  likeCount: { $size: { $ifNull: ["$likes", []] } },
  likedByMe: { $in: [myId, { $ifNull: ["$likes", []] }] },
  // two names to say who liked it, people you know first is a later refinement
  someLikers: { $slice: [{ $ifNull: ["$likes", []] }, -2] },
});

/** Name and face for each id (a deleted account shows as "Someone"). */
export async function peopleOf(d: Db, ids: string[]) {
  const users = await d
    .collection("users")
    .find({ _id: { $in: [...new Set(ids)].filter((x) => ObjectId.isValid(x)).map((x) => new ObjectId(x)) } }, { projection: { ...FACE_FIELDS } })
    .toArray();
  const byId = new Map(users.map((u) => [String(u._id), u]));
  return (id: string) => {
    const u = byId.get(id);
    return { id, name: (u?.name as string) ?? "Someone", photo: photoOf(u) };
  };
}

type Person = (id: string) => { id: string; name: string; photo: string };

export function feedItem(p: Document, myId: string, person: Person, hidden: Set<string>) {
  const poll = p.poll as { options: string[]; votes: Record<string, number> } | undefined;
  return {
    id: String(p._id),
    kind: (p.kind as string) ?? "text",
    text: (p.text as string) ?? "",
    moment: (p.moment as string) ?? null,
    image: p.hasImage ? `/api/meet/posts/${p._id}/image` : ((p.photo as string) ?? null),
    poll: poll
      ? {
          options: poll.options,
          counts: poll.options.map((_, i) => Object.values(poll.votes ?? {}).filter((v) => v === i).length),
          total: Object.keys(poll.votes ?? {}).length,
          myVote: (poll.votes ?? {})[myId] ?? null,
        }
      : null,
    venue: (p.venue as string) ?? null,
    neighborhood: (p.neighborhood as string) ?? "",
    author: person(String(p.authorId)),
    likeCount: p.likeCount as number,
    likedByMe: p.likedByMe as boolean,
    likers: (p.someLikers as string[]).filter((x) => x !== myId && !hidden.has(x)).map((x) => person(x).name.split(" ")[0]),
    commentCount: (p.commentCount as number) ?? 0,
    ago: ago(p.createdAt as Date),
    audience: audienceLabel(p.audience),
    talk: (p.talk as Talk | undefined) ?? null,
  };
}
