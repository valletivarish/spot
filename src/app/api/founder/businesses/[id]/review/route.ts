import { ObjectId } from "mongodb";
import { requireFounder, isResponse, json, fail } from "@/lib/api";
import { db } from "@/lib/collections";
import type { BusinessStatus } from "@/lib/types";

const NEXT: Record<string, BusinessStatus> = {
  approve: "approved",
  reject: "rejected",
  suspend: "suspended",
  restore: "approved",
};

// Approve / reject / suspend a business. Approving is what unlocks its cockpit,
// billing, and diner visibility — the single money-control gate.
export async function POST(req: Request, ctx: RouteContext<"/api/founder/businesses/[id]/review">) {
  const u = await requireFounder();
  if (isResponse(u)) return u;
  const { id } = await ctx.params;
  if (!ObjectId.isValid(id)) return fail("Not found", 404);

  const body = await req.json().catch(() => ({}));
  const status = NEXT[String(body.action)];
  if (!status) return fail("Unknown action");
  const reason = String(body.reason ?? "").trim();
  if (status === "rejected" && !reason) return fail("Add a reason so the owner can fix and resubmit");

  const cols = await db();
  const biz = await cols.businesses.findOne({ _id: new ObjectId(id) });
  if (!biz) return fail("Not found", 404);

  const set: Record<string, unknown> = {
    status,
    reviewedAt: new Date(),
    reviewedBy: u._id!,
    verified: status === "approved",
    rejectionReason: status === "rejected" ? reason : undefined,
  };
  await cols.businesses.updateOne({ _id: biz._id }, { $set: set });
  await cols.audit.insertOne({
    actorId: u._id!,
    actor: u.username,
    action: `business.${body.action}`,
    target: biz._id!.toString(),
    before: { status: biz.status },
    after: { status, reason: reason || undefined },
    createdAt: new Date(),
  });

  return json({ ok: true, status });
}
