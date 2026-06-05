import { ObjectId } from "mongodb";
import { requireFounder, isResponse, json } from "@/lib/api";
import { db } from "@/lib/collections";
import type { AdStatus } from "@/lib/types";

// Founder ad-review queue. Ads are created "pending" and reviewed before they run.
export async function GET(req: Request) {
  const u = await requireFounder();
  if (isResponse(u)) return u;
  const status = new URL(req.url).searchParams.get("status") ?? "pending";
  const cols = await db();
  const filter = status === "all" ? {} : { status: status as AdStatus };
  const docs = await cols.ads.find(filter).sort({ createdAt: -1 }).limit(200).toArray();

  const bizIds = [...new Set(docs.map((a) => a.businessId.toString()))].map((s) => new ObjectId(s));
  const biz = bizIds.length ? await cols.businesses.find({ _id: { $in: bizIds } }).toArray() : [];
  const bn = new Map(biz.map((b) => [b._id!.toString(), b.name]));
  const counts = {
    pending: await cols.ads.countDocuments({ status: "pending" }),
    active: await cols.ads.countDocuments({ status: "active" }),
    paused: await cols.ads.countDocuments({ status: "paused" }),
    rejected: await cols.ads.countDocuments({ status: "rejected" }),
  };
  return json({
    counts,
    ads: docs.map((a) => ({
      id: a._id!.toString(), headline: a.headline, body: a.body, status: a.status, placements: a.placements,
      rate: a.rateCents / 100, budget: a.budgetCents / 100, business: bn.get(a.businessId.toString()) ?? "—",
      neighborhood: a.neighborhood, rejectionReason: a.rejectionReason,
    })),
  });
}
