import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";

export const dynamic = "force-dynamic";

/** For uptime checks: 200 when the app can reach its database. */
export async function GET() {
  const ok = await getDb().then((d) => d.command({ ping: 1 })).then(() => true, () => false);
  return NextResponse.json({ ok }, { status: ok ? 200 : 503, headers: { "Cache-Control": "no-store" } });
}
