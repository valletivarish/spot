import { requireFounder, isResponse, json, fail } from "@/lib/api";
import { db } from "@/lib/collections";
import { DEFAULTS, CONFIG_SCHEMAS, type ConfigNamespace } from "@/lib/config";

function valid(ns: string): ns is ConfigNamespace {
  return ns in DEFAULTS;
}

export async function GET(req: Request) {
  const u = await requireFounder();
  if (isResponse(u)) return u;
  const ns = new URL(req.url).searchParams.get("ns") ?? "";
  if (!valid(ns)) return fail("Unknown namespace", 400);
  const cols = await db();
  const doc = await cols.config.findOne({ namespace: ns }, { sort: { version: -1 } });
  return json({
    ns,
    data: doc?.data ?? DEFAULTS[ns],
    def: DEFAULTS[ns],
    version: doc?.version ?? 0,
    overridden: !!doc,
  });
}

export async function PUT(req: Request) {
  const u = await requireFounder();
  if (isResponse(u)) return u;
  const body = (await req.json().catch(() => ({}))) as { ns?: string; data?: unknown; reset?: boolean };
  const ns = body.ns ?? "";
  if (!valid(ns)) return fail("Unknown namespace", 400);
  const cols = await db();

  if (body.reset) {
    await cols.config.deleteMany({ namespace: ns });
    await cols.audit.insertOne({ actor: u.name, actorId: u._id, action: "config.reset", target: ns, createdAt: new Date() });
    return json({ ok: true, version: 0, overridden: false });
  }

  const parsed = CONFIG_SCHEMAS[ns].safeParse(body.data);
  if (!parsed.success) {
    const msg = parsed.error.issues.slice(0, 3).map((i) => `${i.path.join(".") || "root"}: ${i.message}`).join("; ");
    return fail(`Invalid config — ${msg}`, 422);
  }
  const last = await cols.config.findOne({ namespace: ns }, { sort: { version: -1 } });
  const version = (last?.version ?? 0) + 1;
  await cols.config.insertOne({ namespace: ns, data: parsed.data, version, updatedAt: new Date() });
  await cols.audit.insertOne({ actor: u.name, actorId: u._id, action: "config.update", target: ns, after: { version }, createdAt: new Date() });
  return json({ ok: true, version, overridden: true });
}
