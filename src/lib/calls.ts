// Calls inside a Spot chat. Video and voice unlock once both people have talked a little,
// nothing rings without the other person being in the chat, and no phone number is shared.

export const CALL_UNLOCK_EACH = 3; // messages each person has sent

export type CallState = { unlocked: boolean; needMine: number; needTheirs: number };

export function callState(mine: number, theirs: number, closed = false): CallState {
  const needMine = Math.max(0, CALL_UNLOCK_EACH - mine);
  const needTheirs = Math.max(0, CALL_UNLOCK_EACH - theirs);
  return { unlocked: !closed && needMine === 0 && needTheirs === 0, needMine, needTheirs };
}

/** What still has to happen before calls unlock, in plain words. */
export function callHint(s: CallState, name: string): string {
  if (s.unlocked) return "";
  if (s.needMine && s.needTheirs) return `Calls unlock after you and ${name} have each sent ${CALL_UNLOCK_EACH} messages`;
  if (s.needMine) return `Send ${s.needMine} more ${s.needMine === 1 ? "message" : "messages"} to unlock calls`;
  return `Calls unlock once ${name} has sent ${s.needTheirs} more ${s.needTheirs === 1 ? "message" : "messages"}`;
}

// Signalling between the two browsers: ring, accept or decline, then the WebRTC handshake.
export const SIGNALS = ["ring", "accept", "decline", "busy", "end", "offer", "answer", "ice"] as const;
export type Signal = (typeof SIGNALS)[number];
export const isSignal = (x: unknown): x is Signal => SIGNALS.includes(x as Signal);

/** Longest call we log; anything over this is a phone left on, not a conversation. */
export const MAX_CALL_SECS = 4 * 60 * 60;

export const fmtCall = (secs: number) => (secs < 60 ? `${Math.max(1, Math.round(secs))} sec` : `${Math.round(secs / 60)} min`);
