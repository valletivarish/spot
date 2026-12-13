import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { BSON } from "mongodb";
import { db } from "./helpers";

// Every run starts from a snapshot of the local DB and puts it back afterwards,
// so tests can like, join, post and chat without leaving anything behind.
const FILE = path.join(os.tmpdir(), "spot-e2e-snapshot.json");

export async function snapshot() {
  const all = await db(async (d) => {
    const out: Record<string, unknown[]> = {};
    for (const { name } of await d.listCollections().toArray()) out[name] = await d.collection(name).find().toArray();
    return out;
  });
  fs.writeFileSync(FILE, BSON.EJSON.stringify(all, { relaxed: false }));
}

export async function restore() {
  if (!fs.existsSync(FILE)) return;
  const all = BSON.EJSON.parse(fs.readFileSync(FILE, "utf8"), { relaxed: false }) as Record<string, Record<string, unknown>[]>;
  await db(async (d) => {
    for (const { name } of await d.listCollections().toArray()) if (!(name in all)) await d.collection(name).deleteMany({});
    for (const [name, docs] of Object.entries(all)) {
      await d.collection(name).deleteMany({});
      if (docs.length) await d.collection(name).insertMany(docs);
    }
  });
  fs.rmSync(FILE);
}
