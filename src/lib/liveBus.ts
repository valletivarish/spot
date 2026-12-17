import { EventEmitter } from "node:events";

/**
 * In-process "something changed" signals for live screens (plan chats today).
 * The server says *that* a room changed; the page then reloads it through the normal API,
 * so access rules stay in one place.
 *
 * One process only: with several server instances behind a load balancer, swap this for
 * Redis pub/sub (or similar) so a message posted on one instance reaches viewers on another.
 * Pages also refresh every 20s, so a missed signal only delays an update.
 */
const g = globalThis as unknown as { __spotBus?: EventEmitter };
const bus = g.__spotBus ?? (g.__spotBus = new EventEmitter().setMaxListeners(0));

export const roomKey = (planId: string) => `plan:${planId}`;
/** A one-to-one chat. Its events may carry a payload (call signalling) meant for one member. */
export const convoKey = (convoId: string) => `convo:${convoId}`;

export function publish(room: string, data?: unknown): void {
  bus.emit(room, data);
}

export function subscribe(room: string, fn: (data?: unknown) => void): () => void {
  bus.on(room, fn);
  return () => {
    bus.off(room, fn);
  };
}
