import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { getDb } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { pretty } from "@/lib/categoryLabel";
import { seekingOf, ageRangeOf } from "@/lib/utils";
import { isDemoSeed, datingPhotoOf, datingPhotosOf, photoOf } from "@/lib/photos";
import { datingAgeOf } from "@/lib/dating";
import { placeName } from "@/lib/geo";
import { allow, tooMany } from "@/lib/rateLimit";
import { datingStatus } from "@/lib/datingAccess";

export async function GET() {
  const me = await getCurrentUser();
  if (!me?._id) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  return NextResponse.json({
    name: me.name,
    age: datingAgeOf(me), // null until they tell us; never made up for real people
    dob: me.dob ?? null, // yours, so you always see it
    privacy: me.privacy ?? null,
    needsDob: !isDemoSeed(me.avatarSeed) && Boolean(me.name) && (!me.dob || !me.privacy),
    neighborhood: placeName(me.neighborhood),
    city: me.city ?? "",
    state: me.state ?? "",
    datingOff: Boolean((me as { datingOff?: boolean }).datingOff),
    datingStatus: datingStatus(me),
    bio: me.datingBio || me.bio || "",
    seeking: seekingOf(me),
    ageRange: ageRangeOf(me),
    scope: me.datingScope ?? "anywhere",
    interests: (me.interests ?? []).map(pretty),
    photo: photoOf(me),
    datingPhoto: datingPhotoOf(me),
    hasDatingPhoto: datingPhotosOf(me).length > 0,
    verified: Boolean(me.verification && me.verification !== "none"),
  });
}

export async function PATCH(req: Request) {
  const me = await getCurrentUser();
  if (!me?._id) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const body = (await req.json().catch(() => null)) ?? {};
  const set: Record<string, unknown> = {};
  if (typeof body.bio === "string") set.datingBio = body.bio.slice(0, 280);
  if (["women", "men", "everyone"].includes(body.seeking)) set.seeking = body.seeking;
  if (Array.isArray(body.ageRange)) set.datingAge = ageRangeOf({ datingAge: body.ageRange });
  if (body.scope === "city" || body.scope === "anywhere") set.datingScope = body.scope;
  if (Object.keys(set).length === 0) return NextResponse.json({ error: "nothing to update" }, { status: 400 });
  const d = await getDb();
  if (!(await allow(d, `dating-edit:${me._id}`, 300, 3600))) return tooMany("That's a lot of changes. Try again in an hour.");
  await d.collection("users").updateOne({ _id: new ObjectId(String(me._id)) }, { $set: set });
  return NextResponse.json({ ok: true });
}
