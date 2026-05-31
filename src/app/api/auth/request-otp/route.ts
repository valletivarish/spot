import { json, fail } from "@/lib/api";

export async function POST(req: Request) {
  const { phone } = await req.json().catch(() => ({}));
  if (!phone || String(phone).replace(/\D/g, "").length < 8) {
    return fail("Enter a valid mobile number");
  }
  // Dev: no SMS is sent — the OTP is fixed. Surface it so the demo is frictionless.
  const devOtp = process.env.NODE_ENV !== "production" ? process.env.DEV_OTP ?? "123456" : undefined;
  return json({ ok: true, devOtp });
}
