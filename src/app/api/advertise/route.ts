import { createHash } from "node:crypto";
import { NextResponse } from "next/server";
import { MongoServerError, ObjectId } from "mongodb";
import { getDb } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { areasIn } from "@/lib/areas";
import { areasOf } from "@/lib/geo";
import { MAX_REJECTIONS, checkApplication } from "@/lib/advertise";

const CAT_FOR: Record<string, string> = { cafe: "cafe", gaming: "cafe", restaurant: "restaurant", pub: "pub", gym: "gym", turf: "other", mall: "other", events: "other", other: "other" };

// Where your application stands: none, pending, approved (go to your ads), rejected (with a reason), or blocked.
export async function GET() {
  const me = await getCurrentUser();
  if (!me?._id) return NextResponse.json({ status: "signed-out" });
  const d = await getDb();
  const mine = await d.collection("businesses").find({ ownerId: new ObjectId(String(me._id)) }).sort({ appliedAt: -1 }).toArray();
  const live = mine.find((b) => b.status === "approved");
  const pending = mine.find((b) => b.status === "pending");
  const rejected = mine.filter((b) => b.status === "rejected");
  const status = live ? "approved" : pending ? "pending" : rejected.length >= MAX_REJECTIONS ? "blocked" : rejected.length ? "rejected" : "none";
  return NextResponse.json({
    status,
    business: (live ?? pending ?? rejected[0]) ? { name: (live ?? pending ?? rejected[0])!.name, reason: rejected[0]?.rejectReason ?? "" } : null,
    city: me.city ?? "",
    areas: await areasIn(d, me.city),
    name: me.name ?? "",
    phone: (me as { phone?: string }).phone ?? "",
  });
}

// { action: "start" } marks when the form was opened; { action: "submit", ...form } sends it for review.
export async function POST(req: Request) {
  const me = await getCurrentUser();
  if (!me?._id) return NextResponse.json({ error: "Sign in first" }, { status: 401 });
  if (!me.name || !me.city) return NextResponse.json({ error: "Finish setting up your profile first" }, { status: 400 });
  const b = ((await req.json().catch(() => null)) ?? {}) as Record<string, unknown>;
  const d = await getDb();
  const uid = new ObjectId(String(me._id));

  if (b.action === "start") {
    await d.collection("users").updateOne({ _id: uid }, { $set: { advertiseStartedAt: new Date() } });
    return NextResponse.json({ ok: true });
  }
  if (b.action !== "submit") return NextResponse.json({ error: "bad action" }, { status: 400 });

  const mine = await d.collection("businesses").find({ ownerId: uid }, { projection: { status: 1 } }).toArray();
  if (mine.some((x) => x.status === "approved")) return NextResponse.json({ error: "You already have a business on Spot" }, { status: 409 });
  if (mine.some((x) => x.status === "pending")) return NextResponse.json({ error: "Your application is already with us" }, { status: 409 });
  if (mine.filter((x) => x.status === "rejected").length >= MAX_REJECTIONS) return NextResponse.json({ error: "Please write to us to apply again" }, { status: 403 });

  const startedAt = (me as { advertiseStartedAt?: Date }).advertiseStartedAt ?? null;
  const { app, problem } = checkApplication(b, { startedAt: startedAt ? new Date(startedAt) : null, areas: await areasIn(d, me.city) });
  if (problem) return NextResponse.json({ error: problem }, { status: 400 });
  // the same proof can't sit behind two businesses
  const dupe = await d.collection("businesses").findOne({ "proof.value": app.proof, status: { $in: ["pending", "approved"] } });
  if (dupe) return NextResponse.json({ error: "That registration is already on Spot. Write to us if it's yours" }, { status: 409 });

  const spot = areasOf(me.city).find((a) => a.name === app.area);
  const now = new Date();
  // The id comes from the person and which try this is, so two quick sends can't make two businesses.
  const _id = new ObjectId(createHash("sha256").update(`business:${uid}:${mine.length}`).digest("hex").slice(0, 24));
  try {
    await d.collection("businesses").insertOne({
      _id,
      name: app.name,
      category: CAT_FOR[app.kind] ?? "other",
      bizType: CAT_FOR[app.kind] ?? "other",
      kind: app.kind,
      neighborhood: app.area,
      city: me.city,
      address: app.address,
      // the area's centre until our team pins the exact spot during the call
      location: spot ? { type: "Point", coordinates: spot.center } : undefined,
      ownerId: uid,
      contactName: app.contactName,
      contactPhone: app.phone,
      proof: { kind: app.proofKind, value: app.proof },
      wantsReach: app.reach,
      about: app.about,
      walletBalanceCents: 0,
      verified: false,
      status: "pending",
      subscriptionTier: "free",
      photoSeed: app.name.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
      appliedAt: now,
      createdAt: now,
    });
  } catch (e) {
    if (e instanceof MongoServerError && e.code === 11000) return NextResponse.json({ error: "Your application is already with us" }, { status: 409 });
    throw e;
  }
  await d.collection("users").updateOne({ _id: uid }, { $unset: { advertiseStartedAt: "" } });
  return NextResponse.json({ ok: true });
}
