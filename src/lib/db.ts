import { MongoClient, Db } from "mongodb";

const uri = process.env.MONGODB_URI || "mongodb://localhost:27017/spot";
const options = {};

let clientPromise: Promise<MongoClient>;

// Cache the client across hot-reloads in dev to avoid exhausting connections.
declare global {
  // eslint-disable-next-line no-var
  var _spotMongoClientPromise: Promise<MongoClient> | undefined;
}

if (process.env.NODE_ENV === "development") {
  if (!global._spotMongoClientPromise) {
    global._spotMongoClientPromise = new MongoClient(uri, options).connect();
  }
  clientPromise = global._spotMongoClientPromise;
} else {
  clientPromise = new MongoClient(uri, options).connect();
}

let indexed: Promise<unknown> | null = null;

// Indexes the hot read paths need. createIndex is idempotent, so this runs once per process.
function ensureIndexes(d: Db) {
  return Promise.all([
    d.collection("posts").createIndex({ city: 1, createdAt: -1, _id: -1 }), // city feed, newest first, cursor paging
    d.collection("posts").createIndex({ authorId: 1, createdAt: -1 }), // rate limit and profile posts
    d.collection("follows").createIndex({ from: 1 }),
    d.collection("follows").createIndex({ to: 1 }),
    d.collection("comments").createIndex({ postId: 1, createdAt: 1 }),
    d.collection("messages").createIndex({ convoId: 1, createdAt: 1 }),
    // one reminder per person per plan, even when two requests check at once
    d.collection("notifications").createIndex({ userId: 1, kind: 1, planId: 1 }, { unique: true, partialFilterExpression: { kind: "reminder" } }),
    // one perk code per person per perk (also made by the seed)
    d.collection("redemptions").createIndex({ offerId: 1, userId: 1 }, { unique: true }),
  ]).catch((e) => console.error("ensureIndexes failed", e));
}

/** Returns the `spot` database (name taken from the connection string). */
export async function getDb(): Promise<Db> {
  const client = await clientPromise;
  const d = client.db();
  indexed ??= ensureIndexes(d);
  return d;
}

export default clientPromise;
