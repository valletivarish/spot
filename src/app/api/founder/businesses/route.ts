import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { getDb } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { PROOFS } from "@/lib/advertise";

async function requireFounder() {
  const me = await getCurrentUser();
  return me?._id && (me.roles ?? []).includes("founder") ? me : null;
}

// Businesses waiting to advertise. Call them, check the proof, then approve or reject.
export async function GET() {
  if (!(await requireFounder())) return NextResponse.json({ error: "forbidden" }, { status: 403 });
  const d = await getDb();
  const list = await d.collection("businesses").find({ status: "pending" }).sort({ appliedAt: 1 }).limit(100).toArray();
  return NextResponse.json({
    applications: list.map((b) => ({
      id: String(b._id),
      name: b.name,
      kind: b.kind ?? b.category ?? "",
      where: [b.address, b.neighborhood, b.city].filter(Boolean).join(", "),
      contact: `${b.contactName ?? ""} · ${b.contactPhone ?? ""}`,
      proof: b.proof ? `${PROOFS.find((p) => p.id === b.proof.kind)?.label ?? b.proof.kind}: ${b.proof.value}` : b.gstin ? `GSTIN: ${b.gstin}` : "None given",
      reach: b.wantsReach ?? "",
      about: b.about ?? "",
      appliedAt: b.appliedAt ?? b.createdAt,
    })),
  });
}

// { bizId, action: "approve" | "reject", reason? }
export async function POST(req: Request) {
  const me = await requireFounder();
  if (!me) return NextResponse.json({ error: "forbidden" }, { status: 403 });
  const { bizId, action, reason } = await req.json().catch(() => ({}));
  if (!bizId || !ObjectId.isValid(bizId)) return NextResponse.json({ error: "bad id" }, { status: 400 });
  if (action !== "approve" && action !== "reject") return NextResponse.json({ error: "bad action" }, { status: 400 });
  const d = await getDb();
  const set =
    action === "approve"
      ? { status: "approved", verified: true, reviewedAt: new Date(), reviewedBy: String(me._id) }
      : { status: "rejected", rejectReason: typeof reason === "string" ? reason.slice(0, 200) : "", reviewedAt: new Date(), reviewedBy: String(me._id) };
  const r = await d.collection("businesses").updateOne({ _id: new ObjectId(bizId), status: "pending" }, { $set: set });
  if (!r.matchedCount) return NextResponse.json({ error: "Already reviewed" }, { status: 409 });
  await d.collection("audit").insertOne({ kind: "business_review", bizId, action, by: String(me._id), at: new Date() });
  return NextResponse.json({ ok: true });
}
