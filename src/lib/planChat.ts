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
