/**
 * Plan chat: a group chat for the people going to one plan.
 * Joining a plan doesn't mean you know everyone, so the chat is a place to sort out
 * "where exactly do we meet?" and "running 5 min late". The host decides who can post:
 *   everyone  anyone going can post (the default)
 *   host      announcements only: just the host posts, everyone going can read
 *   off       no chat for this plan
 * Only people going (and the host) can read it; leaving the plan takes you out of it.
 */
export type ChatMode = "everyone" | "host" | "off";
export const CHAT_MODES: ChatMode[] = ["everyone", "host", "off"];

export const chatModeOf = (a: Record<string, unknown>): ChatMode =>
  CHAT_MODES.includes(a.chatMode as ChatMode) ? (a.chatMode as ChatMode) : "everyone";

/** Can this person post right now? */
export function canPost(mode: ChatMode, isHost: boolean): boolean {
  return mode === "everyone" || (mode === "host" && isHost);
}

export const MODE_LABEL: Record<ChatMode, string> = {
  everyone: "Everyone going can chat",
  host: "Only the host can post",
  off: "Chat is off",
};

/** Reasons offered when reporting a chat message. */
export const REPORT_REASONS = ["spam", "harassment", "inappropriate", "other"] as const;
export type ReportReason = (typeof REPORT_REASONS)[number];
export const REASON_LABEL: Record<ReportReason, string> = {
  spam: "Spam or selling",
  harassment: "Harassment or threats",
  inappropriate: "Sexual or inappropriate",
  other: "Something else",
};
/** This many different people reporting a message hides it for everyone. */
export const HIDE_AFTER_REPORTS = 3;

type RawMsg = { fromId?: unknown; system?: boolean; hidden?: boolean; reportedBy?: string[] };

/** Whether you see a message: not from someone you muted or blocked, not one you reported, not hidden by reports (the host still sees those). */
export function visibleTo(m: RawMsg, me: string, isHost: boolean, muted: Set<string>, blocked: Set<string>): boolean {
  if (m.system) return true;
  const from = String(m.fromId ?? "");
  if (from === me) return true;
  if (muted.has(from) || blocked.has(from)) return false;
  if ((m.reportedBy ?? []).includes(me)) return false;
  return !m.hidden || isHost;
}
