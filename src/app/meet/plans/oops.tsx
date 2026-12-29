"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { haptic } from "@/lib/haptics";

/** A short visible line when an action didn't go through, with the warning haptic. */
export function useOops() {
  const [msg, setMsg] = useState("");
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);
  const oops = useCallback((text: string) => {
    haptic("warning");
    setMsg(text);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setMsg(""), 2800);
  }, []);
  return [msg, oops] as const;
}

/** Server error text when it sent one, else a plain fallback. */
export async function errorOf(r: Response, fallback: string, max = 80): Promise<string> {
  const d = await r.json().catch(() => ({}));
  return typeof d?.error === "string" && d.error.length < max ? d.error : fallback;
}

export function Oops({ msg }: { msg: string }) {
  return (
    <div aria-live="assertive" className="pointer-events-none fixed inset-x-0 bottom-[calc(max(0.75rem,env(safe-area-inset-bottom))+148px)] z-40 mx-auto flex max-w-[440px] justify-center px-4">
      <AnimatePresence>
        {msg && (
          <motion.p
            role="alert"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 4 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="rounded-full bg-ink px-4 py-2.5 text-[13.5px] font-semibold text-bg"
            style={{ boxShadow: "var(--shadow-pop)" }}
          >
            {msg}
          </motion.p>
        )}
      </AnimatePresence>
    </div>
  );
}
