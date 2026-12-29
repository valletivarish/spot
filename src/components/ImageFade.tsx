"use client";

import { useEffect } from "react";

// Photos (img.object-cover) shimmer like a skeleton until they load, then fade in (globals.css).
// An attribute added before React has hydrated an image (its Suspense boundary may still be waiting)
// is a hydration mismatch, so a photo is only marked once React owns it; until then it waits in `later`.
const hydrated = (img: HTMLImageElement) => Object.keys(img).some((k) => k.startsWith("__reactFiber$"));
const GIVE_UP_MS = 8000;

export function ImageFade() {
  useEffect(() => {
    const later = new Map<HTMLImageElement, string>(); // image -> the value to set
    const since = Date.now();
    let timer = 0;
    const mark = (img: HTMLImageElement, v: string) => {
      if (img.dataset.ld !== undefined) return;
      if (hydrated(img) || Date.now() - since > GIVE_UP_MS) img.dataset.ld = v;
      else {
        later.set(img, v);
        timer ||= window.setInterval(() => {
          later.forEach((val, el) => {
            if (!el.isConnected) later.delete(el);
            else if (hydrated(el) || Date.now() - since > GIVE_UP_MS) (later.delete(el), (el.dataset.ld ??= val));
          });
          if (!later.size) (clearInterval(timer), (timer = 0));
        }, 150);
      }
    };
    document.querySelectorAll<HTMLImageElement>("img.object-cover").forEach((img) => {
      if (img.complete) mark(img, "");
    });
    const done = (e: Event) => {
      const img = e.target;
      if (img instanceof HTMLImageElement) mark(img, e.type === "load" ? "fade" : "");
    };
    document.addEventListener("load", done, true);
    document.addEventListener("error", done, true);
    return () => {
      document.removeEventListener("load", done, true);
      document.removeEventListener("error", done, true);
      clearInterval(timer);
    };
  }, []);
  return null;
}
