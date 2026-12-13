import { NextResponse } from "next/server";
import { demoOtp, normalizePhone } from "@/lib/phone";

// Stub: in production this sends an OTP over SMS. Until a provider is wired up, only the
// demo code works, and only where demoOtp allows it.
export async function POST(req: Request) {
  const { phone } = await req.json().catch(() => ({}));
  if (normalizePhone(phone).length < 6) {
    return NextResponse.json({ error: "valid phone required" }, { status: 400 });
  }
  if (!demoOtp) return NextResponse.json({ error: "sign-in by SMS is not available yet" }, { status: 503 });
  return NextResponse.json({ ok: true, demoCode: "123456" });
}
