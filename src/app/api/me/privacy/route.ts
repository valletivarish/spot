import { acceptAll } from "@/lib/follows";
import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { getDb } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { dobProblem, isPrivacy, parseDob } from "@/lib/dob";

/**
 * { privacy?: "public" | "private", dob?: "YYYY-MM-DD" }
 * A date of birth can be added once and never changed here, so nobody edits their way into another age.
 */
export async function POST(req: Request) {
  const me = await getCurrentUser();
  if (!me?._id) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const b = (await req.json().catch(() => null)) ?? {};
  const d = await getDb();
  const users = d.collection("users");
  const _id = new ObjectId(String(me._id));
  if (b.privacy !== undefined && !isPrivacy(b.privacy)) return NextResponse.json({ error: "Choose public or private" }, { status: 400 });
  if (b.dob !== undefined) {
    if (me.dob) return NextResponse.json({ error: "Your date of birth can't be changed" }, { status: 409 });
    const problem = dobProblem(b.dob);
    if (problem) return NextResponse.json({ error: problem }, { status: 400 });
    // the check is in the filter too, so two requests at once can't both set it
    const r = await users.updateOne({ _id, dob: { $exists: false } }, { $set: { dob: parseDob(b.dob) }, $unset: { age: "" } });
    if (!r.modifiedCount) return NextResponse.json({ error: "Your date of birth can't be changed" }, { status: 409 });
  }
  if (b.privacy) await users.updateOne({ _id }, { $set: { privacy: b.privacy } });
  if (b.privacy === "public") await acceptAll(d, String(me._id));
  return NextResponse.json({ ok: true });
}
