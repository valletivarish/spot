import { getDb } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { convoKey, subscribe } from "@/lib/liveBus";
import { convoFor } from "@/lib/chatAccess";

/**
 * Server-Sent Events for a one-to-one chat: "changed" when anything in the thread changes,
 * and "call" for call signals addressed to me (never the other person's own signals).
 */
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const me = await getCurrentUser();
  if (!me?._id) return new Response("unauthorized", { status: 401 });
  const { id } = await params;
  const ctx = await convoFor(await getDb(), me, id);
  if ("status" in ctx) return new Response("not allowed", { status: ctx.status });
  const { myId } = ctx;

  const enc = new TextEncoder();
  let stop = () => {};
  const stream = new ReadableStream({
    start(controller) {
      const send = (s: string) => {
        try {
          controller.enqueue(enc.encode(s));
        } catch {
          stop();
        }
      };
      send("retry: 3000\n\n");
      const off = subscribe(convoKey(id), (data) => {
        const sig = data as { to?: string } | undefined;
        if (!sig) return send("event: changed\ndata: {}\n\n");
        if (sig.to === myId) send(`event: call\ndata: ${JSON.stringify(sig)}\n\n`);
      });
      const beat = setInterval(() => send(": keep-alive\n\n"), 25000);
      stop = () => {
        off();
        clearInterval(beat);
      };
      req.signal.addEventListener("abort", () => {
        stop();
        try {
          controller.close();
        } catch {}
      });
    },
    cancel() {
      stop();
    },
  });
  return new Response(stream, {
    headers: { "Content-Type": "text/event-stream; charset=utf-8", "Cache-Control": "no-cache, no-transform", Connection: "keep-alive", "X-Accel-Buffering": "no" },
  });
}
