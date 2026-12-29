import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { getDb } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { cleanId } from "@/lib/ids";
import { allow, tooMany } from "@/lib/rateLimit";
import { hiddenFor } from "@/lib/dating";
import { asIds, followId, followStatus, follows } from "@/lib/follows";
import { notify } from "@/lib/notify";
import { FACE_FIELDS, photoOf } from "@/lib/photos";

/** People you follow, people who follow you, and requests waiting on you. */
export async function GET() {
  const me = await getCurrentUser();
  if (!me?._id) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const d = await getDb();
  const id = String(me._id);
  const [rows, hidden] = await Promise.all([follows(d).find({ $or: [{ from: id }, { to: id }] }).sort({ createdAt: -1 }).limit(2000).toArray(), hiddenFor(d, me)]);
  const users = new Map(
    (await d.collection("users").find({ _id: { $in: asIds(new Set(rows.map((r) => (r.from === id ? r.to : r.from)))) } }, { projection: { neighborhood: 1, ...FACE_FIELDS } }).toArray()).map((u) => [String(u._id), u]),
  );
  const mine = new Map(rows.filter((r) => r.from === id).map((r) => [r.to, r]));
  const list = (keep: (r: (typeof rows)[number]) => boolean, other: "from" | "to") =>
    rows
      .filter((r) => keep(r) && users.has(r[other]) && !hidden.has(r[other]))
      .map((r) => {
        const u = users.get(r[other])!;
        return { id: r[other], name: u.name as string, neighborhood: (u.neighborhood as string) ?? "", photo: photoOf(u), follow: followStatus(mine.get(r[other])) };
      });
  return NextResponse.json({
    following: list((r) => r.from === id, "to"),
    followers: list((r) => r.to === id && r.status === "accepted", "from"),
    requests: list((r) => r.to === id && r.status === "pending", "from"),
  });
}

/** { targetId, action }: follow, unfollow, accept or decline a request, remove a follower. */
export async function POST(req: Request) {
  const me = await getCurrentUser();
  if (!me?._id) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const { targetId: raw, action } = (await req.json().catch(() => null)) ?? {};
  const targetId = cleanId(raw);
  const id = String(me._id);
  if (!targetId || targetId === id) return NextResponse.json({ error: "Couldn't find that person" }, { status: 400 });
  const d = await getDb();
  const mine = followId(id, targetId);
  const theirs = followId(targetId, id);

  if (action === "follow") {
    if ((await hiddenFor(d, me)).has(targetId)) return NextResponse.json({ error: "You can't follow this person" }, { status: 403 });
    if (!(await allow(d, `follow:${id}`, 200, 86400))) return tooMany("You've followed a lot of people today. Try again tomorrow.");
    const them = await d.collection("users").findOne({ _id: new ObjectId(targetId) }, { projection: { privacy: 1 } });
    if (!them) return NextResponse.json({ error: "Couldn't find that person" }, { status: 404 });
    // not chosen yet counts as private, the safer way round
    const status = them.privacy === "public" ? "accepted" : "pending";
    const r = await follows(d).updateOne({ _id: mine }, { $setOnInsert: { from: id, to: targetId, status, createdAt: new Date() } }, { upsert: true });
    if (r.upsertedCount) await notify(targetId, "follow", status === "accepted" ? `${me.name} started following you` : `${me.name} asked to follow you`, "/meet/you/friends?tab=followers", id);
    return NextResponse.json({ status: followStatus(await follows(d).findOne({ _id: mine })) });
  }
  if (action === "unfollow") {
    await follows(d).deleteOne({ _id: mine });
    return NextResponse.json({ status: "none" });
  }
  if (action === "accept") {
    const r = await follows(d).updateOne({ _id: theirs, status: "pending" }, { $set: { status: "accepted" } });
    if (!r.modifiedCount) return NextResponse.json({ error: "That request is no longer there" }, { status: 409 });
    await notify(targetId, "follow", `${me.name} said yes to you following them`, `/meet/people/${id}`, id);
    return NextResponse.json({ ok: true });
  }
  if (action === "decline" || action === "remove") {
    await follows(d).deleteOne({ _id: theirs, status: action === "decline" ? "pending" : "accepted" });
    return NextResponse.json({ ok: true });
  }
  return NextResponse.json({ error: "bad request" }, { status: 400 });
}
