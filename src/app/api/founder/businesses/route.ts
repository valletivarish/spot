import { ObjectId } from "mongodb";
import { requireFounder, isResponse, json } from "@/lib/api";
import { db } from "@/lib/collections";
import type { BusinessStatus } from "@/lib/types";

// The founder's business approval queue. Defaults to pending so the review work
// is front and centre. The whole set is the controlled, billable list of businesses.
export async function GET(req: Request) {
  const u = await requireFounder();
  if (isResponse(u)) return u;
  const status = new URL(req.url).searchParams.get("status") ?? "pending";

  const cols = await db();
  const filter = status === "all" ? {} : { status: status as BusinessStatus };
  const docs = await cols.businesses.find(filter).sort({ appliedAt: -1, createdAt: -1 }).limit(200).toArray();

  const ownerIds = [...new Set(docs.map((b) => b.ownerId?.toString()).filter(Boolean))] as string[];
  const owners = ownerIds.length
    ? await cols.users.find({ _id: { $in: ownerIds.map((s) => new ObjectId(s)) } }).toArray()
    : [];
  const ownerById = new Map(owners.map((o) => [o._id!.toString(), o]));

  const counts = {
    pending: await cols.businesses.countDocuments({ status: "pending" }),
    approved: await cols.businesses.countDocuments({ status: "approved" }),
    rejected: await cols.businesses.countDocuments({ status: "rejected" }),
    suspended: await cols.businesses.countDocuments({ status: "suspended" }),
  };

  return json({
    counts,
    businesses: docs.map((b) => {
      const o = b.ownerId ? ownerById.get(b.ownerId.toString()) : undefined;
      return {
        id: b._id!.toString(), name: b.name, bizType: b.bizType ?? b.category, status: b.status,
        neighborhood: b.neighborhood, city: b.city, address: b.address,
        contactName: b.contactName, contactPhone: b.contactPhone, gstin: b.gstin,
        rejectionReason: b.rejectionReason,
        owner: o ? { name: o.name, username: o.username } : null,
        appliedAt: (b.appliedAt ?? b.createdAt)?.toISOString?.() ?? null,
      };
    }),
  });
}
