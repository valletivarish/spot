"use client";

import { useEffect } from "react";

/** Applies the saved theme on mount (avoids a head <script> + its React warning). */
export function ThemeInit() {
  useEffect(() => {
    try {
      if (localStorage.getItem("spot-theme") === "dark") {
        document.documentElement.classList.add("dark");
      }
    } catch { /* ignore */ }
  }, []);
  return null;
}
