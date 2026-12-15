"use client";

import { useEffect } from "react";

// Photos (img.object-cover) shimmer like a skeleton until they load, then fade in (globals.css).
// Marks run after hydration, so React never sees the extra attribute; one listener covers the app.
export function ImageFade() {
  useEffect(() => {
    document.querySelectorAll<HTMLImageElement>("img.object-cover").forEach((img) => {
      if (img.complete) img.dataset.ld = "";
    });
    const done = (e: Event) => {
      const img = e.target;
      if (img instanceof HTMLImageElement && img.dataset.ld === undefined) img.dataset.ld = e.type === "load" ? "fade" : "";
    };
    document.addEventListener("load", done, true);
    document.addEventListener("error", done, true);
    return () => {
      document.removeEventListener("load", done, true);
      document.removeEventListener("error", done, true);
    };
  }, []);
  return null;
}
