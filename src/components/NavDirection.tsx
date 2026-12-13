"use client";
import { useEffect } from "react";

// Tags each navigation with a direction on <html data-nav>, so the page transition
// can slide the right way: deeper screens come in from the right, going back slides
// them away, and moving between tabs (same depth) just crossfades.
// Back/Forward (popstate) needs to know which way history moved, so every entry we push
// carries its position (`__navIdx`) in history.state, next to the router's own state.
const depth = (path: string) => path.split("?")[0].split("/").filter(Boolean).length;
const TAB_ROOTS = new Set(["/meet", "/meet/plans", "/meet/nearby", "/meet/chats", "/meet/you", "/dating"]);
const KEY = "__navIdx";
const idxOf = (s: unknown) => ((s as Record<string, unknown> | null)?.[KEY] as number | undefined) ?? 0;

export function NavDirection() {
  useEffect(() => {
    const root = document.documentElement;
    let idx = idxOf(history.state);
    let path = location.pathname;
    const push = history.pushState;
    const replace = history.replaceState;
    const stamp = (s: unknown, n: number) => ({ ...((s as object | null) ?? {}), [KEY]: n });
    history.pushState = function (s, unused, url) {
      idx += 1;
      push.call(this, stamp(s, idx), unused, url);
      path = location.pathname;
    };
    history.replaceState = function (s, unused, url) {
      replace.call(this, stamp(s, idxOf(s) || idx), unused, url);
    };

    const onClick = (e: MouseEvent) => {
      const a = (e.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!a || a.target === "_blank" || a.origin !== location.origin) return;
      if (a.closest("[data-tabbar]")) {
        root.dataset.nav = "tab"; // tab bar: Home (/meet) and Plans (/meet/plans) are siblings, whatever the depth
        return;
      }
      const from = depth(location.pathname);
      const to = depth(a.pathname);
      root.dataset.nav = to > from ? "forward" : to < from ? "back" : "tab";
    };
    const onPop = (e: PopStateEvent) => {
      const n = idxOf(e.state);
      const to = location.pathname;
      const sideways = (TAB_ROOTS.has(path) && TAB_ROOTS.has(to)) || depth(path) === depth(to);
      root.dataset.nav = sideways ? "tab" : n < idx ? "back" : "forward";
      idx = n;
      path = to;
    };
    document.addEventListener("click", onClick, true);
    addEventListener("popstate", onPop);
    return () => {
      history.pushState = push;
      history.replaceState = replace;
      document.removeEventListener("click", onClick, true);
      removeEventListener("popstate", onPop);
    };
  }, []);
  return null;
}
