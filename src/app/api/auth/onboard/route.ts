import { dobProblem, isPrivacy, parseDob } from "@/lib/dob";
import { MAX_FIELDS, cleanFields, isWorkKind } from "@/lib/work";
import { NextResponse } from "next/server";
import { DEFAULT_CATEGORIES } from "@/lib/config";
import { ObjectId } from "mongodb";
import { getDb } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { GENDERS, genderChange } from "@/lib/datingAccess";
import { isTenure } from "@/lib/newcomer";
import { canonicalCity } from "@/lib/cities";
import { cityRank } from "@/lib/cityRank";

export async function POST(req: Request) {
  const me = await getCurrentUser();
  if (!me?._id) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const b = (await req.json().catch(() => null)) ?? {};
  const name = (typeof b.name === "string" ? b.name : "").trim();
  if (!name) return NextResponse.json({ error: "name required" }, { status: 400 });
  const known = new Set((DEFAULT_CATEGORIES as { id: string }[]).map((c) => c.id));
  const interests: string[] = Array.isArray(b.interests) ? [...new Set((b.interests as unknown[]).filter((x): x is string => typeof x === "string" && known.has(x)))].slice(0, 12) : [];

  const set: Record<string, unknown> = {
    name: name.slice(0, 60),
    interests,
    skills: interests.map((c) => ({ category: c, level: "all-levels" })),
    profileComplete: 100,
  };
  // "unspecified" only means the question was skipped (the sign-up default), so it never wipes an earlier answer
  if (GENDERS.includes(b.gender)) Object.assign(set, { gender: b.gender }, genderChange(me, b.gender));
  // once saved, a date of birth stays: going through this screen again can't change it
  if (!me.dob) {
    const problem = dobProblem(b.dob);
    if (problem) return NextResponse.json({ error: problem }, { status: 400 });
    set.dob = parseDob(b.dob);
  }
  if (!isPrivacy(b.privacy)) return NextResponse.json({ error: "Choose a public or private account" }, { status: 400 });
  set.privacy = b.privacy;
  if (isWorkKind(b.workKind)) set.workKind = b.workKind;
  if (Array.isArray(b.fields)) set.fields = cleanFields(b.fields, MAX_FIELDS);
  if (isTenure(b.cityTenure)) set.cityTenure = b.cityTenure;
  // a city we don't list yet, typed in (launch cities are saved with your location instead)
  const city = canonicalCity((typeof b.city === "string" ? b.city : "").replace(/[^\p{L} .'-]/gu, ""));
  const moved = city.length >= 2 && city !== me.city;
  if (city.length >= 2) set.city = city;
  if (moved) set.neighborhood = ""; // the area and point saved before belong to another city

  const d = await getDb();
  await d.collection("users").updateOne({ _id: new ObjectId(String(me._id)) }, { $set: set, ...(moved ? { $unset: { location: "" } } : {}) });
  // the founding place is saved now, at the end of sign-up, and never changes
  const saved = await d.collection("users").findOne({ _id: new ObjectId(String(me._id)) }, { projection: { city: 1, createdAt: 1, cityRank: 1 } });
  const rank = saved ? await cityRank(d, saved) : 0;
  return NextResponse.json({ ok: true, rank });
}
