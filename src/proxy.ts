import { NextResponse, type NextRequest } from "next/server";
import { LOCATED_COOKIE, SESSION_COOKIE, isLocated, readSession } from "@/lib/sessionToken";

// The two routes that take a photo in the JSON: a post image can be 2.8 MB of text, a profile photo 1.7 MB.
const UPLOADS = new Set(["/api/meet/feed", "/api/me/photos"]);

// Friends and Dating need a checked location. A plan's chat stays open without one: if your phone can't find you on the way
// there, you can still say so. One-to-one chats, settings and safety live elsewhere and are never closed either.
const needsLocation = (p: string) => /^\/api\/(meet|dating)\//.test(p) && !/^\/api\/meet\/(plans\/[^/]+\/chat(\/|$)|chats$|me$)/.test(p);

// Signed-out visitors only ever see the welcome screen; signed-in people skip it.
// APIs answer 401 on their own; here they only get a size check, before anything reads the body.
export function proxy(req: NextRequest) {
  if (req.nextUrl.pathname.startsWith("/api/")) {
    // a body sent without a length is cut off by proxyClientMaxBodySize in next.config.ts instead
    const max = UPLOADS.has(req.nextUrl.pathname) ? 6_000_000 : 128_000;
    if (Number(req.headers.get("content-length") ?? 0) > max) return NextResponse.json({ error: "That's too big to send" }, { status: 413 });
    const who = needsLocation(req.nextUrl.pathname) ? readSession(req.cookies.get(SESSION_COOKIE)?.value) : null; // signed out: the API says 401
    return who && !isLocated(req.cookies.get(LOCATED_COOKIE)?.value, who.id) ? NextResponse.json({ error: "Turn on your location to use Spot", code: "location" }, { status: 428 }) : NextResponse.next();
  }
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
  matcher: ["/((?!api|_next|.*\\..*).*)", "/api/:path*"],
};
