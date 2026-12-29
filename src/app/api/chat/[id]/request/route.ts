import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { cleanId } from "@/lib/ids";
import { convoFor } from "@/lib/chatAccess";
import { acceptRequest, gateFor } from "@/lib/chatRequests";
import { convoKey, publish } from "@/lib/liveBus";

/** Answer someone who asked to message you. { action: "accept" | "decline" }. The sender isn't told about a no. */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const me = await getCurrentUser();
  if (!me?._id) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const id = cleanId((await params).id) ?? "";
  const { action } = await req.json().catch(() => ({}));
  if (action !== "accept" && action !== "decline") return NextResponse.json({ error: "bad request" }, { status: 400 });
  const d = await getDb();
  const ctx = await convoFor(d, me, id);
  if ("status" in ctx) return NextResponse.json({ error: "not allowed" }, { status: ctx.status });
  if ((await gateFor(d, me, ctx.convo)) !== "asked") return NextResponse.json({ error: "There's nothing to answer here" }, { status: 409 });
  if (action === "accept") {
    await acceptRequest(d, me, ctx.convo, ctx.otherId);
    publish(convoKey(id));
  } else await d.collection("convos").updateOne({ _id: ctx.convo._id }, { $set: { "request.status": "declined" } });
  return NextResponse.json({ ok: true });
}
