import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { getDb } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { datingStatus, genderChange, joinProblem } from "@/lib/datingAccess";
import { cleanDetails } from "@/lib/datingProfile";
import { cleanPrompts, datingAgeOf } from "@/lib/dating";
import { datingPhotosOf } from "@/lib/photos";

/** Where you stand with Dating: new (never joined), on, or paused. */
export async function GET() {
  const me = await getCurrentUser();
  if (!me?._id) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  return NextResponse.json({ status: datingStatus(me), age: datingAgeOf(me), gender: me.gender ?? "", seeking: me.seeking ?? "", photos: datingPhotosOf(me).length });
}

/**
 * { join: {...} }   step into Dating: 18+, who you are, who you'd like to meet, the promise
 * { off: boolean }  pause or resume (only once joined); matches and chats are kept
 * { leave: true }   leave Dating: out of Discover, and the Dating side goes away until you join again
 */
export async function POST(req: Request) {
  const me = await getCurrentUser();
  if (!me?._id) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const b = ((await req.json().catch(() => null)) ?? {}) as { join?: Record<string, unknown>; off?: unknown; leave?: unknown };
  const d = await getDb();
  const _id = new ObjectId(String(me._id));

  if (b.join) {
    const j = b.join;
    // age comes from the date of birth on the account, never from this form
    const problem = joinProblem({ ...j, age: datingAgeOf(me) });
    if (problem) return NextResponse.json({ error: problem }, { status: 400 });
    if (!datingPhotosOf(me).length) return NextResponse.json({ error: "Add at least one photo of yourself" }, { status: 400 });
    const prompts = cleanPrompts(j.prompts);
    await d.collection("users").updateOne(
      { _id },
      {
        $set: {
          gender: j.gender,
          ...genderChange(me, j.gender),
          seeking: j.seeking,
          datingDetails: cleanDetails(j.details),
          ...(prompts.length ? { datingPrompts: prompts } : {}),
          datingJoinedAt: new Date(),
          datingPledgedAt: new Date(),
          datingOff: false,
        },
      },
    );
    return NextResponse.json({ status: "on" });
  }

  if (b.leave === true) {
    await d.collection("users").updateOne({ _id }, { $unset: { datingJoinedAt: "" }, $set: { datingOff: true, mode: "meet" } });
    return NextResponse.json({ status: "new" });
  }

  if (typeof b.off !== "boolean") return NextResponse.json({ error: "Say on or off" }, { status: 400 });
  if (datingStatus(me) === "new") return NextResponse.json({ error: "Join Dating first" }, { status: 409 });
  await d.collection("users").updateOne({ _id }, { $set: { datingOff: b.off, ...(b.off ? { mode: "meet" } : {}) } });
  return NextResponse.json({ status: b.off ? "paused" : "on", datingOff: b.off });
}
