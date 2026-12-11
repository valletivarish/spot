"use client";
import { useEffect } from "react";

// Tags each navigation with a direction on <html data-nav>, so the page transition
// can slide the right way: deeper screens come in from the right, going back slides
// them away, and moving between tabs (same depth) just crossfades.
const depth = (path: string) => path.split("?")[0].split("/").filter(Boolean).length;

export function NavDirection() {
  useEffect(() => {
    const root = document.documentElement;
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
    const onPop = () => (root.dataset.nav = "back");
    document.addEventListener("click", onClick, true);
    addEventListener("popstate", onPop);
    return () => {
      document.removeEventListener("click", onClick, true);
      removeEventListener("popstate", onPop);
    };
  }, []);
  return null;
}
