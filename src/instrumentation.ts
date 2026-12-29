import type { Instrumentation } from "next";

/** Stop a misconfigured production server at startup, not on someone's first visit. */
export function register() {
  if (process.env.NODE_ENV !== "production" || process.env.NEXT_PHASE === "phase-production-build") return;
  const missing = [
    !process.env.MONGODB_URI && "MONGODB_URI is not set",
    (process.env.SESSION_SECRET ?? "").length < 32 && "SESSION_SECRET must be at least 32 characters (openssl rand -base64 48)",
  ].filter(Boolean);
  if (missing.length) throw new Error(`Spot can't start: ${missing.join("; ")}`);
  if (!process.env.NEXT_PUBLIC_SITE_URL) console.warn("NEXT_PUBLIC_SITE_URL is not set: link previews and the sitemap will point at localhost");
}

/** One line per server error, with where it happened and never what the person sent. */
export const onRequestError: Instrumentation.onRequestError = (err, request, context) => {
  const e = err as Error & { digest?: string };
  console.error(JSON.stringify({ at: new Date().toISOString(), level: "error", method: request.method, path: request.path.split("?")[0], route: context.routePath, digest: e.digest, message: e.message, stack: e.stack }));
};
