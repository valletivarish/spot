import { MongoClient, Db, type CreateIndexesOptions, type IndexSpecification } from "mongodb";

// Cached on globalThis so hot reloads in dev don't open a new pool each time.
declare global {
  // eslint-disable-next-line no-var
  var _spotMongo: Promise<MongoClient> | undefined;
}

function connect(): Promise<MongoClient> {
  const uri = process.env.MONGODB_URI || (process.env.NODE_ENV === "production" ? "" : "mongodb://localhost:27017/spot");
  if (!uri) return Promise.reject(new Error("MONGODB_URI is not set"));
  // fail in 8 s rather than leave someone staring at a spinner for the default 30
  return new MongoClient(uri, { serverSelectionTimeoutMS: 8000 }).connect();
}

/** One shared client. A failed connection isn't kept, so the next request tries again. */
function client(): Promise<MongoClient> {
  return (globalThis._spotMongo ??= connect().catch((e) => {
    globalThis._spotMongo = undefined;
    throw e;
  }));
}

let indexed: Promise<unknown> | null = null;

// Indexes the hot read paths need, and the unique ones the app's double-tap handling relies on. createIndex is
// idempotent, so this runs once per process. Keep keys and options the same as scripts/seed.ts, or Mongo refuses them.
function ensureIndexes(d: Db) {
  // each on its own, so one that can't be built (old duplicates, say) doesn't hide what happened to the rest
  const index = (c: string, keys: IndexSpecification, opts?: CreateIndexesOptions) =>
    d.collection(c).createIndex(keys, opts).catch((e) => console.error(`index on ${c} ${JSON.stringify(keys)} failed`, e));
  return Promise.all([
    index("users", { phone: 1 }, { unique: true }), // one account per number, even when two first logins race
    index("users", { username: 1 }, { unique: true }),
    index("users", { location: "2dsphere" }),
    index("users", { city: 1 }), // Dating deck and People lists read one city at a time
    index("users", { privacy: 1 }), // every feed and plan list asks who is private
    index("venues", { location: "2dsphere" }),
    index("activities", { location: "2dsphere" }),
    index("activities", { startAt: 1 }),
    index("activities", { "rsvps.userId": 1, startAt: 1 }), // plans you're in: Home, clash checks, reminders
    index("groups", { slug: 1 }, { unique: true }),
    index("groups", { "members.userId": 1 }), // your groups, whatever the city
    index("flags", { key: 1 }, { unique: true }),
    index("config", { namespace: 1, version: -1 }),
    index("friendships", { members: 1 }),
    index("planMessages", { planId: 1, createdAt: 1 }),
    index("posts", { city: 1, createdAt: -1, _id: -1 }), // city feed, newest first, cursor paging
    index("posts", { authorId: 1, createdAt: -1 }), // rate limit and profile posts
    index("convos", { members: 1, lastMessageAt: -1 }), // inbox and the unread badge
    index("notifications", { userId: 1, createdAt: -1 }),
    index("datingMatches", { pair: 1 }),
    index("photos", { userId: 1 }),
    index("ads", { status: 1 }),
    index("adEvents", { adId: 1, userId: 1, createdAt: -1 }),
    index("vibes", { city: 1 }),
    index("vibes", { city: 1, slot: 1 }, { unique: true, partialFilterExpression: { slot: { $exists: true } } }), // one Film talk and one Match talk per city
    index("addaVotes", { q: 1, city: 1, option: 1, createdAt: -1 }),
    index("addaVotes", { userId: 1 }),
    index("posts", { "talk.kind": 1, city: 1, createdAt: -1 }, { partialFilterExpression: { "talk.kind": { $exists: true } } }),
    index("groups", { city: 1 }),
    index("follows", { from: 1 }),
    index("follows", { to: 1 }),
    index("comments", { postId: 1, createdAt: 1 }),
    index("messages", { convoId: 1, createdAt: 1 }),
    index("vibeMessages", { vibeId: 1, createdAt: 1 }),
    // one like per person per person (writes upsert on this pair); "who liked me" reads by toId
    index("datingLikes", { fromId: 1, toId: 1 }, { unique: true }),
    index("datingLikes", { toId: 1 }),
    // one reminder per person per plan, even when two requests check at once
    index("notifications", { userId: 1, kind: 1, planId: 1 }, { unique: true, partialFilterExpression: { kind: "reminder" } }),
    // one perk code per person per perk (also made by the seed), and no two people with the same code
    index("redemptions", { offerId: 1, userId: 1 }, { unique: true }),
    index("redemptions", { code: 1 }, { unique: true }),
    index("locationFlags", { createdAt: 1 }, { expireAfterSeconds: 30 * 86400 }),
    index("locationFlags", { userId: 1, createdAt: -1 }),
    index("tables", { memberIds: 1, revealedAt: -1 }),
    index("tableAgain", { tableId: 1 }),
    index("rateLimits", { expireAt: 1 }, { expireAfterSeconds: 0 }),
  ]);
}

/** Returns the `spot` database (name taken from the connection string). */
export async function getDb(): Promise<Db> {
  const d = (await client()).db();
  indexed ??= ensureIndexes(d);
  return d;
}
