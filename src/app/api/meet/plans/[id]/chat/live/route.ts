import { ObjectId } from "mongodb";
import { getDb } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { cleanId } from "@/lib/ids";
import { roomKey, subscribe } from "@/lib/liveBus";

/**
 * Server-Sent Events for one plan chat: sends "changed" whenever a message, setting or
 * moderation change lands, and a comment every 25s so proxies keep the connection open.
 * Only the host and people going may listen.
 */
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const me = await getCurrentUser();
  if (!me?._id) return new Response("unauthorized", { status: 401 });
  const id = cleanId((await params).id);
  if (!id) return new Response("bad id", { status: 400 });
  const d = await getDb();
  const plan = await d.collection("activities").findOne({ _id: new ObjectId(id) }, { projection: { organizerId: 1, rsvps: 1 } });
  const myId = String(me._id);
  const allowed =
    !!plan &&
    (String(plan.organizerId) === myId || ((plan.rsvps as { userId: string; status: string }[]) ?? []).some((r) => r.userId === myId && r.status === "in"));
  if (!allowed) return new Response("forbidden", { status: 403 });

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
      const off = subscribe(roomKey(id), () => send("event: changed\ndata: {}\n\n"));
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
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    },
  });
}
