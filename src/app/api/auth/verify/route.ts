import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { setSession } from "@/lib/session";
import { demoOtp, normalizePhone } from "@/lib/phone";
import { HOME_CITY } from "@/lib/geo";

export async function POST(req: Request) {
  const { phone, otp } = await req.json().catch(() => ({}));
  const clean = normalizePhone(phone);
  if (clean.length < 6 || !demoOtp || String(otp) !== "123456") {
    return NextResponse.json({ error: "invalid code" }, { status: 401 });
  }
  const d = await getDb();
  const existing = await d.collection("users").findOne({ phone: clean });
  if (existing) {
    await setSession(String(existing._id));
    return NextResponse.json({ isNew: false, complete: (existing.profileComplete ?? 0) >= 80 });
  }

  const seed = `u${clean.replace(/\D/g, "")}${Date.now().toString(36)}`;
  const doc = {
    phone: clean,
    name: "",
    username: `spot_${Date.now().toString(36)}`,
    bio: "",
    gender: "unspecified",
    avatarSeed: seed,
    city: HOME_CITY,
    interests: [] as string[],
    skills: [] as { category: string; level: string }[],
    verification: "phone",
    attended: 0,
    organized: 0,
    noShows: 0,
    hostRating: 0,
    ratingCount: 0,
    badges: [] as string[],
    streak: 0,
    cohorts: [] as string[],
    roles: [] as string[],
    createdAt: new Date(),
    profileComplete: 20,
  };
  const r = await d.collection("users").insertOne(doc);
  await setSession(String(r.insertedId));
  return NextResponse.json({ isNew: true, complete: false });
}
