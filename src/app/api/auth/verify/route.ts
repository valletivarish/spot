import { db } from "@/lib/collections";
import { setSession } from "@/lib/session";
import { json, fail } from "@/lib/api";
import { userDTO } from "@/lib/enrich";

export async function POST(req: Request) {
  const { phone, code } = await req.json().catch(() => ({}));
  const expected = process.env.DEV_OTP ?? "123456";
  if (String(code) !== expected) return fail("Invalid code", 401);
  if (!phone) return fail("Missing phone");

  const cols = await db();
  const user = await cols.users.findOne({ phone: String(phone) });
  if (!user) return json({ needsOnboarding: true, phone: String(phone) });

  await setSession(user._id!.toString());
  return json({ user: userDTO(user) });
}
