import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { getDb } from "@/lib/db";
import { clearSession, getCurrentUser } from "@/lib/session";

/** Signs out this device. { everywhere: true } also signs out every other device: a new session version makes older cookies stop working. */
export async function POST(req: Request) {
  const b = (await req.json().catch(() => null)) ?? {};
  if (b.everywhere === true) {
    const me = await getCurrentUser();
    if (me?._id) await (await getDb()).collection("users").updateOne({ _id: new ObjectId(String(me._id)) }, { $inc: { sessionVersion: 1 } });
  }
  await clearSession();
  return NextResponse.json({ ok: true });
}
