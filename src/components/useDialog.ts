"use client";

import { useEffect, useRef } from "react";

const FOCUSABLE = 'a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])';
const open: HTMLElement[] = []; // the last one is on top; only it answers the keyboard

/**
 * Keyboard behaviour for a sheet or dialog. Put the returned ref on the element with role="dialog".
 * Focus moves in, Tab stays in, Escape closes, and focus goes back to what opened it.
 */
export function useDialog<T extends HTMLElement = HTMLDivElement>(onClose: () => void, active = true) {
  const ref = useRef<T>(null);
  const close = useRef(onClose);
  useEffect(() => {
    close.current = onClose;
  });
  useEffect(() => {
    const box = ref.current;
    if (!active || !box) return;
    const from = document.activeElement as HTMLElement | null;
    open.push(box);
    // the sheet itself, not its first field: focusing a field would throw up the phone's keyboard
    if (!box.contains(from)) {
      if (!box.hasAttribute("tabindex")) box.tabIndex = -1;
      box.style.outline = "none";
      box.focus({ preventScroll: true });
    }
    const onKey = (e: KeyboardEvent) => {
      if (open[open.length - 1] !== box) return;
      if (e.key === "Escape") {
        e.stopPropagation();
        close.current();
      }
      if (e.key !== "Tab") return;
      const all = [...box.querySelectorAll<HTMLElement>(FOCUSABLE)].filter((x) => x.getClientRects().length);
      if (!all.length) return e.preventDefault();
      const at = document.activeElement;
      const first = all[0];
      const last = all[all.length - 1];
      if (!box.contains(at) || (e.shiftKey ? at === first || at === box : at === last)) {
        e.preventDefault();
        (e.shiftKey ? last : first).focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      open.splice(open.indexOf(box), 1);
      if (from?.isConnected) from.focus({ preventScroll: true });
    };
  }, [active]);
  return ref;
}
