import { requireFounder, isResponse, json, fail } from "@/lib/api";
import { db } from "@/lib/collections";
import { FLAG_DEFS } from "@/lib/flags";
import type { FlagRule } from "@/lib/types";

export async function GET() {
  const u = await requireFounder();
  if (isResponse(u)) return u;
  const cols = await db();
  let docs = await cols.flags.find({}).toArray();
  const have = new Set(docs.map((d) => d.key));
  const missing = FLAG_DEFS.filter((f) => !have.has(f.key));
  if (missing.length) {
    await cols.flags.insertMany(
      missing.map((f) => ({
        key: f.key, label: f.label, description: f.description, group: f.group,
        klass: f.klass, defaultEnabled: f.defaultEnabled, rules: [], updatedAt: new Date(),
      }))
    );
    docs = await cols.flags.find({}).toArray();
  }
  const flags = docs.map((d) => ({
    key: d.key, label: d.label, description: d.description, group: d.group,
    klass: d.klass, defaultEnabled: d.defaultEnabled, rules: d.rules ?? [],
  }));
  return json({ flags });
}

export async function PATCH(req: Request) {
  const u = await requireFounder();
  if (isResponse(u)) return u;
  const { key, defaultEnabled, rules } = (await req.json().catch(() => ({}))) as {
    key?: string; defaultEnabled?: boolean; rules?: FlagRule[];
  };
  if (!key) return fail("Missing flag key");
  const cols = await db();
  const before = await cols.flags.findOne({ key });
  if (!before) return fail("Unknown flag", 404);

  const set: Record<string, unknown> = { updatedAt: new Date() };
  if (typeof defaultEnabled === "boolean") set.defaultEnabled = defaultEnabled;
  if (Array.isArray(rules)) set.rules = rules;
  await cols.flags.updateOne({ key }, { $set: set });
  await cols.audit.insertOne({
    actor: u.name, actorId: u._id, action: "flag.update", target: key,
    before: { defaultEnabled: before.defaultEnabled, rules: before.rules },
    after: set, createdAt: new Date(),
  });
  return json({ ok: true });
}
