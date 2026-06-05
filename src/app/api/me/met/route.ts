import { ObjectId } from "mongodb";
import { getCurrentUser } from "@/lib/session";
import { db } from "@/lib/collections";
import { json } from "@/lib/api";
import { metSetFor, userDTO } from "@/lib/enrich";

// People the viewer has actually shown up alongside at activities (co-attendance).
// This is the real-world social graph the strategy is built on: you meet by doing.
export async function GET() {
  const me = await getCurrentUser();
  if (!me) return json({ people: [] });
  const met = await metSetFor(me);
  if (met.size === 0) return json({ people: [] });

  const cols = await db();
  const ids = [...met].slice(0, 24).map((s) => new ObjectId(s));
  const users = await cols.users.find({ _id: { $in: ids } }).toArray();
  return json({ people: users.map((u) => userDTO(u, me)) });
}
