import { NextResponse } from "next/server";
import { setLocated, setSession } from "@/lib/session";

// Dev-only convenience: forge a session for local verification. 404 in production.
export async function GET(req: Request) {
  if (process.env.NODE_ENV === "production") {
    return new NextResponse("not found", { status: 404 });
  }
  const url = new URL(req.url);
  const u = url.searchParams.get("u");
  const to = url.searchParams.get("to") ?? "/";
  if (!u) return new NextResponse("missing ?u=<userId>", { status: 400 });
  await setSession(u);
  await setLocated(u); // seeded people stay where the seed put them
  return NextResponse.redirect(new URL(to, url.origin));
}
