import { NextResponse } from "next/server";

// Stub: in production this sends an OTP over SMS. In dev the code is always 123456.
export async function POST(req: Request) {
  const { phone } = await req.json().catch(() => ({}));
  if (!phone || String(phone).replace(/\D/g, "").length < 6) {
    return NextResponse.json({ error: "valid phone required" }, { status: 400 });
  }
  return NextResponse.json({ ok: true, devOtp: "123456" });
}
