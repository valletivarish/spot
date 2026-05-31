import { getCurrentUser } from "@/lib/session";
import { flagsFor, json } from "@/lib/api";
import { userDTO } from "@/lib/enrich";

export async function GET() {
  const user = await getCurrentUser();
  const flags = await flagsFor(user);
  return json({ user: user ? userDTO(user) : null, flags });
}
