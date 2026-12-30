import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { convoFor } from "@/lib/chatAccess";
import { getDb } from "@/lib/db";
import { isSeedUser } from "@/lib/dating";
import { cleanThree, threeView } from "@/lib/firstThree";
import { cleanId } from "@/lib/ids";
import { convoKey, publish } from "@/lib/liveBus";
import { notify } from "@/lib/notify";
import { allow, tooMany } from "@/lib/rateLimit";
import { getCurrentUser } from "@/lib/session";
import { hashString } from "@/lib/utils";

/** { answers: [0|1, 0|1, 0|1] }: your side of the three questions. The first answers stand. */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const me = await getCurrentUser();
  if (!me?._id) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const id = cleanId((await params).id);
  const answers = cleanThree((await req.json().catch(() => null))?.answers);
  if (!id || !answers) return NextResponse.json({ error: "Answer all three" }, { status: 400 });

  const d = await getDb();
  const ctx = await convoFor(d, me, id);
  if ("status" in ctx) return NextResponse.json({ error: "not allowed" }, { status: ctx.status });
  const { convo, myId, otherId } = ctx;
  if (convo.kind !== "dating") return NextResponse.json({ error: "dating only" }, { status: 400 });
  if (convo.closed) return NextResponse.json({ error: "closed" }, { status: 409 });
  if (!(await allow(d, `three:${myId}`, 60, 3600))) return tooMany();

  const convos = d.collection("convos");
  const _id = new ObjectId(id);
  const r = await convos.updateOne({ _id, [`three.${myId}`]: { $exists: false } }, { $set: { [`three.${myId}`]: answers } });
  // on a developer's machine nobody is behind the demo people, so they answer for themselves. Never when it's live.
  if (process.env.NODE_ENV !== "production") {
    const them = await d.collection("users").findOne<{ phone?: string; age?: number; avatarSeed?: string }>({ _id: new ObjectId(otherId) });
    if (them && isSeedUser(them)) await convos.updateOne({ _id, [`three.${otherId}`]: { $exists: false } }, { $set: { [`three.${otherId}`]: [0, 1, 2].map((i) => hashString(id + i) % 2) } });
  }
  const now = await convos.findOne({ _id });
  const view = threeView(id, now?.three, myId, otherId);
  if (r.modifiedCount) {
    const name = String(me.name ?? "Your match").split(" ")[0];
    await notify(otherId, "match", view.theirs ? `${name} answered too. See what you both said` : `${name} answered three questions. Yours open theirs`, `/chat/${id}`, me._id);
    publish(convoKey(id));
  }
  return NextResponse.json({ three: view });
}
