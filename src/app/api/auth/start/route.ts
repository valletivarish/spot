import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { DEMO_CODE, demoCodeOpens, normalizePhone, signInAllowed } from "@/lib/phone";
import { tooMany } from "@/lib/rateLimit";

// Stub: in production this sends an OTP over SMS. Until a provider is wired up, only the
// demo code works, and only for the people demoCodeOpens allows.
export async function POST(req: Request) {
  const { phone } = (await req.json().catch(() => null)) ?? {};
  const clean = normalizePhone(phone);
  if (!clean) return NextResponse.json({ error: "Enter a 10-digit Indian mobile number" }, { status: 400 });
  const d = await getDb();
  if (!(await signInAllowed(d, req, "start", clean))) return tooMany("Too many codes asked for. Try again in 15 minutes.");
  const user = await d.collection("users").findOne({ phone: clean }, { projection: { phone: 1, avatarSeed: 1, roles: 1 } });
  if (!demoCodeOpens(user)) return NextResponse.json({ error: "Sign-in by SMS isn't open yet" }, { status: 503 });
  return NextResponse.json({ ok: true, demoCode: DEMO_CODE });
}
