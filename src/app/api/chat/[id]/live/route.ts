import { ObjectId } from "mongodb";
import { getDb } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { cleanId } from "@/lib/ids";
import { convoKey, subscribe } from "@/lib/liveBus";
import { convoFor } from "@/lib/chatAccess";

/**
 * Server-Sent Events for a one-to-one chat: "changed" when anything in the thread changes,
 * and "call" for call signals addressed to me (never the other person's own signals).
 */
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const me = await getCurrentUser();
  if (!me?._id) return new Response("unauthorized", { status: 401 });
  const id = cleanId((await params).id) ?? "";
  const d = await getDb();
  const ctx = await convoFor(d, me, id);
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
      const close = () => {
        stop();
        try {
          controller.close();
        } catch {}
      };
      // every beat checks the person is still allowed in: signed out everywhere, deleted, blocked or removed from the chat ends the stream (and the call signals on it)
      const beat = setInterval(async () => {
        try {
          const u = await d.collection("users").findOne({ _id: new ObjectId(myId) });
          const ok = u && !u.deleting && Number(u.sessionVersion ?? 0) === Number(me.sessionVersion ?? 0) && !("status" in (await convoFor(d, u, id)));
          if (ok) send(": keep-alive\n\n");
          else close();
        } catch {
          send(": keep-alive\n\n");
        }
      }, 25000);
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
