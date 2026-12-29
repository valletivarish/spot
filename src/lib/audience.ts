import { ObjectId, type Db, type Document } from "mongodb";
import { closeTo, tiesOf, type Ties } from "./follows";
import { cleanFields, cleanKinds } from "./work";
import type { Audience } from "./audienceText";

// Who may see a post or a plan. There is one rule, written as a database filter, and every place that reads
// posts or plans adds it: lists, single items, photos, likes, comments and votes. That way a hidden post
// can't be reached through a side door.

export type Viewer = { ties: Ties; close: Set<string>; kind: string | null; fields: string[]; privateIds: string[]; groupIds: ObjectId[] };

export function cleanAudience(input: unknown, isPrivate = false): Audience {
  const a = (input ?? {}) as Record<string, unknown>;
  const who = a.who === "friends" || a.who === "followers" ? a.who : "everyone";
  return { who: isPrivate && who === "everyone" ? "followers" : who, kinds: cleanKinds(a.kinds), fields: cleanFields(a.fields) };
}

export async function viewerOf(d: Db, me: { _id?: unknown; blockedIds?: unknown[]; workKind?: unknown; fields?: unknown }): Promise<Viewer> {
  const [ties, privateIds, groupIds] = await Promise.all([tiesOf(d, me), d.collection("users").distinct("_id", { privacy: "private" }), d.collection("groups").distinct("_id", { "members.userId": String(me._id) })]);
  return { ties, close: closeTo(ties), kind: typeof me.workKind === "string" && me.workKind ? me.workKind : null, fields: cleanFields(me.fields), privateIds: privateIds.map(String), groupIds };
}

// ids are text in most rows and ObjectIds in some older ones
const both = (ids: Iterable<string>) => [...ids].flatMap((x) => (ObjectId.isValid(x) ? [x, new ObjectId(x)] : [x]));
/** "everyone", or posted before there was a choice. */
const OPEN = { $in: [null, "everyone"] };

function reaches(v: Viewer, author: string): Document[] {
  return [
    {
      $or: [
        { "audience.who": OPEN },
        { "audience.who": "friends", [author]: { $in: both(v.ties.friends) } },
        { "audience.who": "followers", [author]: { $in: both([...v.ties.friends, ...v.ties.following]) } },
      ],
    },
    { $or: [{ "audience.kinds.0": { $exists: false } }, ...(v.kind ? [{ "audience.kinds": v.kind }] : [])] },
    { $or: [{ "audience.fields.0": { $exists: false } }, ...(v.fields.length ? [{ "audience.fields": { $in: v.fields } }] : [])] },
  ];
}

/** Private accounts this person isn't connected to. */
const shutTo = (v: Viewer) => both(v.privateIds.filter((x) => !v.ties.friends.has(x) && !v.ties.following.has(x)));

export const STORY_HOURS = 24;
const since = (now: number) => new Date(now - STORY_HOURS * 3600e3);

/** Posts this person may see: their own, and others' that reach them. */
export function postsFor(v: Viewer, now = Date.now()): Document {
  const mine = { authorId: { $in: both([v.ties.me]) } };
  // a private account's posts are for friends and followers, including what it posted while public
  return {
    $and: [
      { authorId: { $nin: both(v.ties.hidden) } },
      {
        $or: [
          mine,
          {
            $and: [
              { authorId: { $nin: shutTo(v) } },
              ...reaches(v, "authorId"),
              { $or: [{ storyOnly: { $ne: true } }, { authorId: { $in: both(v.close) }, createdAt: { $gte: since(now) } }] },
            ],
          },
        ],
      },
    ],
  };
}

/** Stories: the last day, from you, your friends, and people you follow who follow you back. */
export function storiesFor(v: Viewer, now = Date.now()): Document {
  return { $and: [postsFor(v, now), { authorId: { $in: both([v.ties.me, ...v.close]) }, createdAt: { $gte: since(now) } }] };
}

/** Not called off by its host. A cancelled plan stays in the database for the people who were going. */
export const NOT_CANCELLED: Document = { status: { $ne: "cancelled" } };

/**
 * Plans this person may see: hosting, going, or it reaches them. A private account's plans reach friends, followers and the plan's group. Saturday Tables are only for people seated at them.
 * Cancelled plans are left out, unless `withCancelled` (the one plan page says "cancelled" instead of "not found").
 */
export function plansFor(v: Viewer, withCancelled = false): Document {
  return {
    $and: [
      ...(withCancelled ? [] : [NOT_CANCELLED]),
      { organizerId: { $nin: both(v.ties.hidden) } },
      { $or: [{ organizerId: { $in: both([v.ties.me]) } }, { rsvps: { $elemMatch: { userId: { $in: both([v.ties.me]) }, status: "in" } } }, { $and: [{ tableId: { $exists: false } }, { $or: [{ organizerId: { $nin: shutTo(v) } }, { groupId: { $in: v.groupIds } }] }, ...reaches(v, "organizerId")] }] },
    ],
  };
}

/** Recaps this person may see: their own, and others' unless blocked or a private account they aren't connected to. */
export const recapsFor = (v: Viewer): Document => ({ $or: [{ authorId: { $in: both([v.ties.me]) } }, { authorId: { $nin: [...both(v.ties.hidden), ...shutTo(v)] } }] });

/** For places with no viewer, like a shared link or Dating: only what's open to everyone. */
export const OPEN_TO_ALL: Document = { "audience.who": OPEN, "audience.kinds.0": { $exists: false }, "audience.fields.0": { $exists: false }, storyOnly: { $ne: true }, tableId: { $exists: false }, ...NOT_CANCELLED };
