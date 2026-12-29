import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { getDb } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { cleanId } from "@/lib/ids";

// "Not for me": this person won't see this ad again. Kept to the latest 200.
export async function POST(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const me = await getCurrentUser();
  if (!me?._id) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const id = cleanId((await params).id);
  if (!id) return NextResponse.json({ error: "bad id" }, { status: 400 });
  const d = await getDb();
  await d.collection("users").updateOne(
    { _id: new ObjectId(String(me._id)) },
    { $push: { hiddenAdIds: { $each: [id], $slice: -200 } } as never },
  );
  await d.collection("ads").updateOne({ _id: new ObjectId(id) }, { $inc: { hides: 1 } });
  return NextResponse.json({ ok: true });
}
