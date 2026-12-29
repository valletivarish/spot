import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { getDb } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { cleanId } from "@/lib/ids";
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
  const { action, reason, ...b } = (await req.json().catch(() => null)) ?? {};
  const bizId = cleanId(b.bizId ?? b.id);
  if (!bizId) return NextResponse.json({ error: "bad id" }, { status: 400 });
  if (action === "credit") {
    // money the founder received outside the app: this only records it, nothing is charged
    const rupees = b.rupees;
    if (typeof rupees !== "number" || !Number.isInteger(rupees) || rupees < 1 || rupees > 100000) return NextResponse.json({ error: "Enter a whole number of rupees from 1 to 1,00,000" }, { status: 400 });
    const note = typeof b.note === "string" ? b.note.trim().slice(0, 200) : "";
    const d = await getDb();
    const cents = rupees * 100;
    // the same credit twice within 20 seconds is a double tap: the filter lets only the first one through
    const key = `${me._id}:${cents}:${note}`, recent = new Date(Date.now() - 20_000);
    const biz = await d.collection("businesses").findOneAndUpdate(
      { _id: new ObjectId(bizId), status: "approved", $or: [{ lastCreditKey: { $ne: key } }, { lastCreditAt: { $lt: recent } }] },
      { $inc: { walletBalanceCents: cents }, $set: { lastCreditKey: key, lastCreditAt: new Date() } },
      { returnDocument: "after", projection: { walletBalanceCents: 1 } },
    );
    if (!biz) {
      const exists = await d.collection("businesses").findOne({ _id: new ObjectId(bizId), status: "approved" }, { projection: { _id: 1 } });
      return NextResponse.json(exists ? { error: "That credit was just recorded. Wait a few seconds to record it again." } : { error: "Only approved businesses can be credited" }, { status: exists ? 409 : 404 });
    }
    const walletBalanceCents = Number(biz.walletBalanceCents ?? 0);
    try {
      await d.collection("walletTransactions").insertOne({ businessId: new ObjectId(bizId), kind: "credit_founder", amountCents: cents, balanceAfterCents: walletBalanceCents, ...(note ? { note } : {}), createdBy: String(me._id), createdAt: new Date() });
    } catch (e) {
      await d.collection("businesses").updateOne({ _id: new ObjectId(bizId) }, { $inc: { walletBalanceCents: -cents }, $unset: { lastCreditKey: "" } }); // no ledger row, no money
      throw e;
    }
    await d.collection("audit").insertOne({ kind: "wallet_credit", bizId, cents, by: String(me._id), at: new Date() });
    return NextResponse.json({ ok: true, walletBalanceCents });
  }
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
