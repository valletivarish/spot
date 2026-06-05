import { ObjectId } from "mongodb";
import { requireFounder, isResponse, json, fail } from "@/lib/api";
import { db } from "@/lib/collections";
import type { AdStatus } from "@/lib/types";

const NEXT: Record<string, AdStatus> = { approve: "active", reject: "rejected", pause: "paused", resume: "active" };

// Approve (-> active/live), reject (with reason), or pause an ad.
export async function POST(req: Request, ctx: RouteContext<"/api/founder/ads/[id]/review">) {
  const u = await requireFounder();
  if (isResponse(u)) return u;
  const { id } = await ctx.params;
  if (!ObjectId.isValid(id)) return fail("Not found", 404);
  const body = await req.json().catch(() => ({}));
  const status = NEXT[String(body.action)];
  if (!status) return fail("Unknown action");
  const reason = String(body.reason ?? "").trim();
  if (status === "rejected" && !reason) return fail("Add a reason so the advertiser can fix it");

  const cols = await db();
  const ad = await cols.ads.findOne({ _id: new ObjectId(id) });
  if (!ad) return fail("Not found", 404);
  await cols.ads.updateOne({ _id: ad._id }, { $set: { status, reviewedAt: new Date(), reviewedBy: u._id!, rejectionReason: status === "rejected" ? reason : undefined } });
  await cols.audit.insertOne({ actorId: u._id!, actor: u.username, action: `ad.${body.action}`, target: ad._id!.toString(), before: { status: ad.status }, after: { status }, createdAt: new Date() });
  return json({ ok: true, status });
}
