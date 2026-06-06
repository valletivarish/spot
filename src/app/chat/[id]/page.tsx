"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowLeft, Send, Loader2, MoreVertical, Ban, Flag, Check } from "lucide-react";

type Msg = { id: string; fromId: string; text: string; createdAt: string };
type Data = {
  meId: string;
  kind: "dating" | "friends";
  other: { id: string; name: string; neighborhood: string; photo: string };
  messages: Msg[];
};

export default function ChatThread() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [data, setData] = useState<Data | null>(null);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [menu, setMenu] = useState(false);
  const [toast, setToast] = useState("");
  const endRef = useRef<HTMLDivElement>(null);

  async function block() {
    if (!data) return;
    await fetch("/api/safety/block", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ targetId: data.other.id, action: "block" }) }).catch(() => {});
    router.push(data.kind === "friends" ? "/meet" : "/dating");
  }
  async function report() {
    if (!data) return;
    await fetch("/api/safety/report", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ targetId: data.other.id, reason: "inappropriate" }) }).catch(() => {});
    setMenu(false);
    setToast("Thanks, we will look into it.");
    setTimeout(() => setToast(""), 2500);
  }

  useEffect(() => {
    fetch(`/api/chat/${id}`)
      .then((r) => r.json())
      .then((d) => setData(d.error ? null : d))
      .catch(() => setData(null));
  }, [id]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [data?.messages.length]);

  const send = useCallback(async () => {
    const body = text.trim();
    if (!body || !data) return;
    setText("");
    setSending(true);
    const optimistic: Msg = { id: `tmp-${Date.now()}`, fromId: data.meId, text: body, createdAt: new Date().toISOString() };
    setData({ ...data, messages: [...data.messages, optimistic] });
    try {
      const r = await fetch(`/api/chat/${id}`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ text: body }),
      });
      const saved = await r.json();
      setData((cur) =>
        cur ? { ...cur, messages: cur.messages.map((m) => (m.id === optimistic.id ? { ...saved } : m)) } : cur
      );
    } finally {
      setSending(false);
    }
  }, [text, data, id]);

  if (data === null) {
    return (
      <div className="grid h-dvh place-items-center bg-bg">
        <Loader2 className="animate-spin text-ink-faint" />
      </div>
    );
  }

  const friends = data.kind === "friends";
  const accentBtn = friends ? "bg-mint text-bg" : "bg-rose text-white";
  const mine = friends ? "bg-mint text-bg" : "bg-rose text-white";
  const back = () => router.push(friends ? "/meet" : "/dating/matches");

  return (
    <div className={`${friends ? "theme-day " : ""}flex h-dvh flex-col bg-bg text-ink`}>
      <header className="flex items-center gap-3 border-b border-line bg-surface/80 px-3 py-2.5 backdrop-blur-xl pt-[max(0.625rem,env(safe-area-inset-top))]">
        <button onClick={back} className="press grid size-9 place-items-center rounded-full text-ink-soft">
          <ArrowLeft size={20} />
        </button>
        <img src={data.other.photo} alt="" className="size-9 rounded-full object-cover" />
        <div className="min-w-0 flex-1">
          <p className="truncate font-display text-base font-semibold leading-tight text-ink">{data.other.name}</p>
          {data.other.neighborhood && <p className="truncate text-[11px] text-ink-faint">{data.other.neighborhood}</p>}
        </div>
        <button onClick={() => setMenu(true)} className="press grid size-9 place-items-center rounded-full text-ink-soft" aria-label="More">
          <MoreVertical size={20} />
        </button>
      </header>

      <div className="flex-1 space-y-2 overflow-y-auto px-4 py-4">
        {data.messages.length === 0 ? (
          <div className="grid h-full place-items-center text-center">
            <div>
              <img src={data.other.photo} alt="" className="mx-auto size-20 rounded-full object-cover" />
              <p className="mt-3 font-display text-lg font-semibold text-ink">Say hello to {data.other.name}</p>
              <p className="mt-1 text-sm text-ink-soft">{friends ? "You share interests nearby." : "You liked each other."}</p>
            </div>
          </div>
        ) : (
          data.messages.map((m) => {
            const isMine = m.fromId === data.meId;
            return (
              <motion.div
                key={m.id}
                initial={{ opacity: 0, y: 6, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                className={`flex ${isMine ? "justify-end" : "justify-start"}`}
              >
                <span
                  className={`max-w-[78%] rounded-2xl px-3.5 py-2 text-[15px] leading-snug ${
                    isMine ? `${mine} rounded-br-md` : "rounded-bl-md border border-line bg-surface text-ink"
                  }`}
                >
                  {m.text}
                </span>
              </motion.div>
            );
          })
        )}
        <div ref={endRef} />
      </div>

      <div className="border-t border-line bg-surface px-3 py-2.5 pb-[max(0.625rem,env(safe-area-inset-bottom))]">
        <div className="flex items-center gap-2">
          <input
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && send()}
            placeholder={`Message ${data.other.name}`}
            className="h-11 flex-1 rounded-full border border-line-strong bg-bg-2 px-4 text-[15px] text-ink outline-none placeholder:text-ink-faint focus:border-ink-faint"
          />
          <button
            onClick={send}
            disabled={sending || !text.trim()}
            className={`press grid size-11 shrink-0 place-items-center rounded-full ${accentBtn} disabled:opacity-40`}
            aria-label="Send"
          >
            <Send size={18} />
          </button>
        </div>
      </div>

      <AnimatePresence>
        {menu && (
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            onClick={() => setMenu(false)}
            className="fixed inset-0 z-50 mx-auto flex max-w-[440px] items-end bg-bg/60 backdrop-blur-sm"
          >
            <motion.div
              initial={{ y: 60 }} animate={{ y: 0 }} exit={{ y: 60 }}
              transition={{ type: "spring", stiffness: 400, damping: 34 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full rounded-t-3xl border-t border-line bg-surface p-3 pb-[max(1rem,env(safe-area-inset-bottom))]"
            >
              <button onClick={report} className="press flex w-full items-center gap-3 rounded-2xl px-4 py-3.5 text-left text-[15px] font-semibold text-ink">
                <Flag size={18} className="text-ink-soft" /> Report {data.other.name}
              </button>
              <button onClick={block} className="press flex w-full items-center gap-3 rounded-2xl px-4 py-3.5 text-left text-[15px] font-semibold text-rose">
                <Ban size={18} /> Block {data.other.name}
              </button>
              <button onClick={() => setMenu(false)} className="press mt-1 w-full rounded-2xl px-4 py-3.5 text-[15px] font-semibold text-ink-soft">Cancel</button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {toast && (
        <div className="fixed inset-x-0 bottom-24 z-50 mx-auto flex max-w-[440px] justify-center px-4">
          <div className="flex items-center gap-2 rounded-full bg-ink px-4 py-2.5 text-sm font-semibold text-bg">
            <Check size={15} /> {toast}
          </div>
        </div>
      )}
    </div>
  );
}
