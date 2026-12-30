import { cleanTalk, isTalk } from "@/lib/adda";
import { reachOf } from "@/lib/reach";
import { NextResponse } from "next/server";
import { cleanAudience, postsFor, storiesFor, viewerOf } from "@/lib/audience";
import { cleanFields } from "@/lib/work";
import { ObjectId, type Document } from "mongodb";
import { getDb } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { allow, tooMany } from "@/lib/rateLimit";
import { readJpeg } from "@/lib/photoStore";
import { ago, feedItem, feedProject, peopleOf } from "@/lib/feedPost";
import { isMoment } from "@/lib/moments";

// The Friends feed: everyday posts from people in your city, newest first.
// - scoped to the city and paged by a (createdAt, _id) cursor on an index
// - like and comment counts come from the post itself, never by loading every like or comment
// - uploaded photos are served from /api/meet/posts/:id/image, so the feed JSON stays small
const PAGE = 12;
const isFrom = (x: unknown): x is "everyone" | "following" | "friends" => x === "everyone" || x === "following" || x === "friends";

const encode = (p: Document) => `${new Date(p.createdAt).getTime()}_${p._id}`;
function decode(c: string | null) {
  const [t, id] = (c ?? "").split("_");
  return t && ObjectId.isValid(id ?? "") ? { at: new Date(Number(t)), id: new ObjectId(id) } : null;
}

export async function GET(req: Request) {
  const me = await getCurrentUser();
  if (!me?._id) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const myId = String(me._id);
  const d = await getDb();
  const cursor = decode(new URL(req.url).searchParams.get("cursor"));
  const city = { $in: await reachOf(d, me) };

  const params = new URL(req.url).searchParams;
  // Adda: only posts about something, whatever Home is set to show
  const talk = params.get("talk");
  const talkMatch = talk === null ? null : isTalk(talk) ? { "talk.kind": talk } : { "talk.kind": { $exists: true } };
  const v = await viewerOf(d, me);
  // what I asked Home to show: a choice just made (?from=&fields=) is saved, otherwise the last one is used
  const saved = me.feed ?? {};
  const asked = params.get("from");
  const pref: { from: "everyone" | "following" | "friends"; fields: ReturnType<typeof cleanFields> } = talkMatch ? { from: "everyone", fields: [] } : { from: isFrom(asked) ? asked : isFrom(saved.from) ? saved.from : "everyone", fields: cleanFields(asked === null ? saved.fields : (params.get("fields") ?? "").split(",")) };
  if (asked !== null && !cursor && !talkMatch) await d.collection("users").updateOne({ _id: new ObjectId(myId) }, { $set: { feed: pref } });
  const only: Document[] = [];
  const mine = { authorId: myId };
  if (pref.from !== "everyone") only.push({ authorId: { $in: [myId, ...v.ties.friends, ...(pref.from === "following" ? v.ties.following : [])] } });
  if (pref.fields.length) only.push({ $or: [mine, { authorId: { $in: (await d.collection("users").distinct("_id", { city, fields: { $in: pref.fields } })).map(String) } }] });
  // friends and people you follow can be anywhere; everyone else is your city
  const match: Document = { $and: [postsFor(v), { storyOnly: { $ne: true } }, ...only, ...(talkMatch ? [talkMatch] : []), ...(pref.from === "everyone" ? [{ city }] : [])], createdAt: { $gte: new Date(Date.now() - 30 * 864e5) } };
  if (cursor) match.$or = [{ createdAt: { $lt: cursor.at } }, { createdAt: cursor.at, _id: { $lt: cursor.id } }];

  const posts = await d
    .collection("posts")
    .aggregate([
      { $match: match },
      { $sort: { createdAt: -1, _id: -1 } },
      { $limit: PAGE + 1 },
      { $project: feedProject(myId) },
    ])
    .toArray();
  const more = posts.length > PAGE;
  const page = posts.slice(0, PAGE);

  // stories: me, my friends, and people I follow who follow me back (first page only)
  const stories = cursor || talkMatch
    ? undefined
    : await d
        .collection("posts")
        .aggregate([
          { $match: storiesFor(v) },
          { $sort: { createdAt: -1 } },
          {
            $group: {
              _id: "$authorId",
              latest: { $first: "$createdAt" },
              posts: {
                $push: {
                  id: "$_id", text: "$text", moment: "$moment", photo: "$photo", createdAt: "$createdAt",
                  hasImage: { $gt: [{ $strLenCP: { $ifNull: ["$image", ""] } }, 0] },
                },
              },
            },
          },
          { $sort: { latest: -1 } },
          { $limit: 20 },
        ])
        .toArray();

  const userIds = [...new Set([...page.flatMap((p) => [String(p.authorId), ...(p.someLikers as string[])]), ...(stories ?? []).map((s) => String(s._id))])];
  const person = await peopleOf(d, userIds);

  const feed = page.map((p) => feedItem(p, myId, person, v.ties.hidden));

  return NextResponse.json({
    me: myId,
    pref,
    feed,
    next: more ? encode(page[page.length - 1]) : null,
    ...(stories
      ? {
          stories: stories.map((s) => ({
            ...person(String(s._id)),
            mine: String(s._id) === myId,
            // oldest first, the way a story plays
            posts: (s.posts as Document[]).reverse().map((x) => ({
              id: String(x.id),
              text: (x.text as string) ?? "",
              moment: (x.moment as string) ?? null,
              image: x.hasImage ? `/api/meet/posts/${x.id}/image` : ((x.photo as string) ?? null),
              ago: ago(x.createdAt as Date),
            })),
          })),
        }
      : {}),
  });
}

export async function POST(req: Request) {
  const me = await getCurrentUser();
  if (!me?._id) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const myId = String(me._id);
  const body = (await req.json().catch(() => null)) ?? {};
  const text = typeof body.text === "string" ? body.text.trim() : "";
  // the app always sends a JPEG it has already resized to about 1080px; readJpeg checks the bytes, not just the label
  const photo = body.image ? readJpeg(body.image) : null;
  if (photo && "error" in photo) return NextResponse.json({ error: photo.error }, { status: 400 });
  const image: string = photo ? body.image : "";
  const pollOptions = Array.isArray(body.poll) ? body.poll.map((o: unknown) => String(o).trim().slice(0, 60)).filter(Boolean).slice(0, 4) : [];
  const venue = typeof body.venue === "string" ? body.venue.trim().slice(0, 80) : "";
  const talk = cleanTalk(body.talk);
  if (body.talk && !talk) return NextResponse.json({ error: "Say what it's about" }, { status: 400 });
  const moment = isMoment(body.moment) ? body.moment : undefined;
  if (!text && !image && pollOptions.length < 2 && !venue) return NextResponse.json({ error: "empty" }, { status: 400 });

  const d = await getDb();
  // one post every 15 seconds per person, checked on the (authorId, createdAt) index
  if (await d.collection("posts").findOne({ authorId: myId, createdAt: { $gte: new Date(Date.now() - 15_000) } }, { projection: { _id: 1 } }))
    return NextResponse.json({ error: "Wait 15 seconds between posts" }, { status: 429 });
  if (!(await allow(d, `post:${myId}`, 60, 86400))) return tooMany("You've posted a lot today. Try again tomorrow.");

  const doc: Record<string, unknown> = {
    authorId: myId,
    kind: "text",
    text: text.slice(0, 600),
    image,
    ...(moment && !talk ? { moment } : {}),
    ...(talk && body.storyOnly !== true ? { talk } : {}),
    neighborhood: me.neighborhood ?? "",
    city: me.city ?? "",
    // a story is always for people close to you, whatever was picked
    ...(body.storyOnly === true ? { storyOnly: true } : { audience: cleanAudience(body.audience, me.privacy === "private") }),
    likes: [] as string[],
    commentCount: 0,
    createdAt: new Date(),
  };
  if (pollOptions.length >= 2) {
    doc.kind = "poll";
    doc.poll = { options: pollOptions, votes: {} as Record<string, number> };
  } else if (venue) {
    doc.kind = "checkin";
    doc.venue = venue;
  } else if (image) {
    doc.kind = "image";
  }
  const r = await d.collection("posts").insertOne(doc);
  return NextResponse.json({ id: String(r.insertedId) });
}
