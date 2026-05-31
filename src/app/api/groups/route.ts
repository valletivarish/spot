import { db } from "@/lib/collections";
import { getCurrentUser } from "@/lib/session";
import { json, fail } from "@/lib/api";
import { groupDTO, userMapFor } from "@/lib/enrich";
import type { Group } from "@/lib/types";

const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

export async function GET(req: Request) {
  const q = new URL(req.url).searchParams;
  const viewer = await getCurrentUser();
  const cols = await db();
  const filter: Record<string, unknown> = {};
  if (q.get("category")) filter.category = q.get("category");
  if (q.get("mine") === "true" && viewer) filter["members.userId"] = viewer._id;

  const docs = await cols.groups.find(filter).limit(60).toArray();
  return json({ groups: docs.map((g) => groupDTO(g, new Map(), viewer?._id?.toString())) });
}

export async function POST(req: Request) {
  const viewer = await getCurrentUser();
  if (!viewer) return fail("Sign in to create a group", 401);
  const b = await req.json().catch(() => ({}));
  if (!b.name || !b.category) return fail("Name and category are required");

  const cols = await db();
  let s = slug(b.name);
  if (await cols.groups.findOne({ slug: s })) s = `${s}-${Math.floor(10 + Math.random() * 89)}`;

  const group: Group = {
    name: b.name,
    slug: s,
    description: b.description,
    category: b.category,
    neighborhood: b.neighborhood ?? viewer.neighborhood ?? "HSR Layout",
    city: viewer.city ?? "Bengaluru",
    coverSeed: s,
    access: b.access ?? "open",
    womenOnly: !!b.womenOnly,
    members: [{ userId: viewer._id!, role: "admin", joinedAt: new Date(), attendance: 0 }],
    recurringDays: b.recurringDays ?? [],
    recurringTime: b.recurringTime,
    createdAt: new Date(),
  };
  const r = await cols.groups.insertOne(group);
  const um = await userMapFor([viewer._id]);
  return json({ group: groupDTO({ ...group, _id: r.insertedId }, um, viewer._id!.toString(), true) }, { status: 201 });
}
