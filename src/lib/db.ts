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

/** Returns the `spot` database (name taken from the connection string). */
export async function getDb(): Promise<Db> {
  const client = await clientPromise;
  return client.db();
}

export default clientPromise;
