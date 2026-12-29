import { ageOf } from "@/lib/dob";
import { NextResponse } from "next/server";
import { datingStatus } from "@/lib/datingAccess";
import { ObjectId } from "mongodb";
import { getDb } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { DATING_PROMPTS, cleanPrompts } from "@/lib/dating";
import { allow, tooMany } from "@/lib/rateLimit";
import { cleanDetails, cleanFilters } from "@/lib/datingProfile";

// Dating-only profile bits: up to three prompt answers and the opener new matches see.
export async function GET() {
  const me = await getCurrentUser();
  if (!me?._id) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  if (datingStatus(me) === "new") return NextResponse.json({ error: "Join Dating first" }, { status: 403 });
  return NextResponse.json({
    prompts: me.datingPrompts ?? [],
    openingQuestion: me.openingQuestion ?? "",
    details: me.datingDetails ?? {},
    filters: me.datingFilters ?? {},
    age: ageOf(me),
    options: DATING_PROMPTS,
  });
}

export async function PATCH(req: Request) {
  const me = await getCurrentUser();
  if (!me?._id) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  if (datingStatus(me) === "new") return NextResponse.json({ error: "Join Dating first" }, { status: 403 });
  const body = (await req.json().catch(() => null)) ?? {};
  const set: Record<string, unknown> = {};
  if (body.prompts !== undefined) set.datingPrompts = cleanPrompts(body.prompts);
  if (body.details !== undefined) set.datingDetails = cleanDetails(body.details);
  if (body.filters !== undefined) set.datingFilters = cleanFilters(body.filters);
  if (typeof body.openingQuestion === "string") set.openingQuestion = body.openingQuestion.trim().slice(0, 140);
  if (!Object.keys(set).length) return NextResponse.json({ error: "bad request" }, { status: 400 });
  const d = await getDb();
  if (!(await allow(d, `dating-edit:${me._id}`, 300, 3600))) return tooMany("That's a lot of changes. Try again in an hour.");
  await d.collection("users").updateOne({ _id: new ObjectId(String(me._id)) }, { $set: set });
  return NextResponse.json({
    prompts: set.datingPrompts ?? me.datingPrompts ?? [],
    openingQuestion: set.openingQuestion ?? me.openingQuestion ?? "",
    details: set.datingDetails ?? me.datingDetails ?? {},
    filters: set.datingFilters ?? me.datingFilters ?? {},
  });
}
