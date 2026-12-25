// Message requests. Someone you have no tie to gets one short message, then waits for a yes.
export type ChatRequest = { from: string; status: "pending" | "accepted" | "declined"; at: Date; used?: boolean };
/** open: chat freely. new: I may send my one message. sent: waiting on them. asked: they're waiting on me. */
export type Gate = "open" | "new" | "sent" | "asked";
export const REQUEST_MAX = 300; // characters
export const REQUESTS_A_DAY = 10;

/** connected: you're friends, or the person being asked already follows the one asking. */
export function gateOf(r: ChatRequest | null | undefined, myId: string, connected: boolean): Gate {
  if (!r || r.status === "accepted" || connected) return "open";
  if (r.from !== myId) return "asked";
  // a "no" looks the same as no answer yet, so saying no is never awkward
  return r.used ? "sent" : "new";
}
