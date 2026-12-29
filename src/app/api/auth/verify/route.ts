import { randomBytes } from "node:crypto";
import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { setSession } from "@/lib/session";
import { DEMO_CODE, demoCodeOpens, normalizePhone, signInAllowed } from "@/lib/phone";
import { deleteAccount } from "@/lib/deleteAccount";
import { tooMany } from "@/lib/rateLimit";

export async function POST(req: Request) {
  const { phone, otp } = (await req.json().catch(() => null)) ?? {};
  const clean = normalizePhone(phone);
  const wrong = () => NextResponse.json({ error: "That code is not right" }, { status: 401 });
  if (!clean) return wrong();
  const d = await getDb();
  if (!(await signInAllowed(d, req, "verify", clean))) return tooMany("Too many tries. Try again in 15 minutes.");
  const users = d.collection("users");
  let existing = await users.findOne({ phone: clean });
  if (String(otp) !== DEMO_CODE || !demoCodeOpens(existing)) return wrong();
  if (existing?.deleting) {
    // a delete that stopped half way: finish it, and this number starts a fresh account
    await deleteAccount(d, String(existing._id));
    existing = null;
  }
  if (existing) {
    await setSession(String(existing._id));
    return NextResponse.json({ isNew: false, complete: (existing.profileComplete ?? 0) >= 80 });
  }

  const seed = `u${clean}${Date.now().toString(36)}`;
  const doc = {
    phone: clean,
    name: "",
    username: `spot_${randomBytes(5).toString("hex")}`,
    bio: "",
    gender: "unspecified",
    avatarSeed: seed,
    city: "", // picked or shared during onboarding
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
  try {
    await setSession(String((await users.insertOne(doc)).insertedId));
  } catch (e) {
    // a double tap: the other request already made this person's account, so sign in to that one
    const won = (e as { code?: number }).code === 11000 ? await users.findOne({ phone: clean }, { projection: { _id: 1 } }) : null;
    if (!won) throw e;
    await setSession(String(won._id));
  }
  return NextResponse.json({ isNew: true, complete: false });
}
