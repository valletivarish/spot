import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { getDb } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { notify } from "@/lib/notify";
import { publish, roomKey } from "@/lib/liveBus";
import { HIDE_AFTER_REPORTS, REPORT_REASONS, type ReportReason } from "@/lib/planChat";

type Body = { action?: string; messageId?: string; userId?: string; reason?: ReportReason };

/**
 * Keeping a plan chat pleasant:
 *   anyone going   report a message, mute (or unmute) someone for themselves
 *   the host       remove a message, stop (or let) someone post
 * A message reported by HIDE_AFTER_REPORTS different people is hidden for everyone until reviewed.
 */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const me = await getCurrentUser();
  if (!me?._id) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const { id } = await params;
  if (!ObjectId.isValid(id)) return NextResponse.json({ error: "bad id" }, { status: 400 });
  const b = (await req.json().catch(() => ({}))) as Body;
  const d = await getDb();
  const plan = await d.collection("activities").findOne({ _id: new ObjectId(id) });
  if (!plan) return NextResponse.json({ error: "This plan was cancelled" }, { status: 404 });
  const myId = String(me._id);
  const hostId = String(plan.organizerId ?? "");
  const isHost = hostId === myId;
  const going = ((plan.rsvps as { userId: string; status: string }[]) ?? []).some((r) => r.userId === myId && r.status === "in");
  if (!isHost && !going) return NextResponse.json({ error: "Join the plan first" }, { status: 403 });

  const msg = b.messageId && ObjectId.isValid(b.messageId) ? await d.collection("planMessages").findOne({ _id: new ObjectId(b.messageId), planId: id }) : null;
  const who = String(b.userId ?? msg?.fromId ?? "");

  switch (b.action) {
    case "report": {
      if (!msg || msg.system) return NextResponse.json({ error: "That message is gone" }, { status: 404 });
      if (String(msg.fromId) === myId) return NextResponse.json({ error: "That's your own message" }, { status: 400 });
      const reason = REPORT_REASONS.includes(b.reason as ReportReason) ? b.reason : "other";
      // one report per person per message: reporting again changes nothing and doesn't ping the host again
      const r = await d.collection("planMessages").findOneAndUpdate({ _id: msg._id, reportedBy: { $ne: myId } }, { $addToSet: { reportedBy: myId } }, { returnDocument: "after" });
      if (!r) return NextResponse.json({ ok: true, hidden: Boolean(msg.hidden), already: true });
      await d.collection("reports").insertOne({
        kind: "plan-message",
        fromId: myId,
        targetId: String(msg.fromId),
        planId: id,
        messageId: String(msg._id),
        text: String(msg.text ?? "").slice(0, 500),
        reason,
        status: "open",
        createdAt: new Date(),
      });
      const n = ((r.reportedBy as string[]) ?? []).length;
      if (n >= HIDE_AFTER_REPORTS) {
        await d.collection("planMessages").updateOne({ _id: msg._id }, { $set: { hidden: true } });
        publish(roomKey(id)); // everyone's chat drops it right away
      }
      if (hostId && hostId !== myId) await notify(hostId, "report", `A message in ${plan.title} was reported`, `/plan-chat/${id}`);
      return NextResponse.json({ ok: true, hidden: n >= HIDE_AFTER_REPORTS });
    }
    case "mute":
    case "unmute": {
      if (!ObjectId.isValid(who) || who === myId) return NextResponse.json({ error: "Pick someone" }, { status: 400 });
      const key = { planId: id, userId: myId, mutedId: who };
      if (b.action === "mute") await d.collection("planMutes").updateOne(key, { $setOnInsert: { ...key, createdAt: new Date() } }, { upsert: true });
      else await d.collection("planMutes").deleteOne(key);
      return NextResponse.json({ ok: true });
    }
    case "remove": {
      if (!isHost) return NextResponse.json({ error: "Only the host can remove messages" }, { status: 403 });
      if (!msg || msg.system) return NextResponse.json({ error: "That message is gone" }, { status: 404 });
      await d.collection("planMessages").updateOne({ _id: msg._id }, { $set: { removed: true, removedAt: new Date() } });
      publish(roomKey(id));
      return NextResponse.json({ ok: true });
    }
    case "silence":
    case "unsilence": {
      if (!isHost) return NextResponse.json({ error: "Only the host can do that" }, { status: 403 });
      if (!ObjectId.isValid(who) || who === myId) return NextResponse.json({ error: "Pick someone" }, { status: 400 });
      const u = await d.collection("users").findOne({ _id: new ObjectId(who) }, { projection: { name: 1 } });
      const first = String(u?.name ?? "They").split(" ")[0];
      const silence = b.action === "silence";
      await d.collection("activities").updateOne({ _id: plan._id }, silence ? { $addToSet: { chatSilenced: who } } : ({ $pull: { chatSilenced: who } } as never));
      await d.collection("planMessages").insertOne({ planId: id, system: true, text: silence ? `${first} can no longer post here` : `${first} can post again`, createdAt: new Date() });
      publish(roomKey(id));
      return NextResponse.json({ ok: true });
    }
  }
  return NextResponse.json({ error: "Unknown action" }, { status: 400 });
}
