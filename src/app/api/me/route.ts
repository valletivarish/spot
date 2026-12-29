import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { getDb } from "@/lib/db";
import { clearSession, getCurrentUser } from "@/lib/session";
import { deleteAccount, holdsMoney } from "@/lib/deleteAccount";

/** { confirm: "DELETE" }: deletes the account and everything that is theirs (see lib/deleteAccount), then signs out. Calling it again after a failure finishes the job. */
export async function DELETE(req: Request) {
  const me = await getCurrentUser({ deleting: true });
  if (!me?._id) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const b = (await req.json().catch(() => null)) ?? {};
  if (b.confirm !== "DELETE") return NextResponse.json({ error: "Type DELETE to confirm" }, { status: 400 });
  const d = await getDb();
  const myId = String(me._id);
  if (await holdsMoney(d, myId)) return NextResponse.json({ error: "Your business still has money in its wallet. Write to us to settle it before you delete your account." }, { status: 409 });
  // from here nothing else they do is accepted (getCurrentUser), so a post or RSVP can't land after its cleanup
  await d.collection("users").updateOne({ _id: new ObjectId(myId) }, { $set: { deleting: true } });
  await deleteAccount(d, myId);
  await clearSession();
  return NextResponse.json({ ok: true });
}
