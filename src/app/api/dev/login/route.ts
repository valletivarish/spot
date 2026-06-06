import { NextResponse } from "next/server";
import { setSession } from "@/lib/session";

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
  return NextResponse.redirect(new URL(to, url.origin));
}
