import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE, readSession } from "@/lib/sessionToken";

// Signed-out visitors only ever see the welcome screen; signed-in people skip it.
// APIs answer 401 on their own, so they are left out.
export function proxy(req: NextRequest) {
  const signedIn = !!readSession(req.cookies.get(SESSION_COOKIE)?.value);
  const { pathname } = req.nextUrl;
  if (pathname === "/welcome") return signedIn ? NextResponse.redirect(new URL("/", req.url)) : NextResponse.next();
  // a shared plan link: anyone can see the invite
  if (pathname.startsWith("/p/")) return NextResponse.next();
  // businesses can read how advertising works before signing in (applying needs an account)
  if (pathname === "/advertise") return NextResponse.next();
  if (!signedIn && pathname !== "/") return NextResponse.redirect(new URL("/welcome", req.url));
  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!api|_next|.*\\..*).*)"],
};
