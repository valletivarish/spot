import { NextResponse } from "next/server";
import { DEFAULT_CATEGORIES } from "@/lib/config";
import { ObjectId } from "mongodb";
import { getDb } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { isTenure } from "@/lib/newcomer";
import { canonicalCity } from "@/lib/cities";

export async function POST(req: Request) {
  const me = await getCurrentUser();
  if (!me?._id) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const b = await req.json().catch(() => ({}));
  const name = String(b.name ?? "").trim();
  if (!name) return NextResponse.json({ error: "name required" }, { status: 400 });
  const known = new Set((DEFAULT_CATEGORIES as { id: string }[]).map((c) => c.id));
  const interests: string[] = Array.isArray(b.interests) ? [...new Set((b.interests as unknown[]).filter((x): x is string => typeof x === "string" && known.has(x)))].slice(0, 12) : [];

  const set: Record<string, unknown> = {
    name: name.slice(0, 60),
    interests,
    skills: interests.map((c) => ({ category: c, level: "all-levels" })),
    profileComplete: 100,
  };
  if (["female", "male", "nonbinary", "unspecified"].includes(b.gender)) set.gender = b.gender;
  if (typeof b.age !== "number" || b.age < 18 || b.age > 99) return NextResponse.json({ error: "Spot is for people 18 and over" }, { status: 400 });
  set.age = Math.round(b.age);
  if (isTenure(b.cityTenure)) set.cityTenure = b.cityTenure;
  // a city we don't list yet, typed in (launch cities are saved with your location instead)
  const city = canonicalCity(String(b.city ?? "").replace(/[^\p{L} .'-]/gu, ""));
  if (city.length >= 2) set.city = city;

  const d = await getDb();
  await d.collection("users").updateOne({ _id: new ObjectId(String(me._id)) }, { $set: set });
  return NextResponse.json({ ok: true });
}
