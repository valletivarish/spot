"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { LocateError, isHere, locateMe, refused, type LocateCode } from "@/lib/locate";
import { LogoPulse } from "./Logo";
import { LocationNeeded } from "./LocationNeeded";

const REFRESH_MS = 15 * 6e4;
const LAST = "spot:located-at";
// a slow GPS or a dropped connection is not the person's doing: what we checked a moment ago still counts
const PASSING: LocateCode[] = ["lost", "offline", "unnamed", "invalid", "coarse"];
const nothing = () => () => {};

/**
 * Friends and Dating open only with a checked location. It's looked up again when you open Spot, when you come back,
 * and every so often while it's open. The server holds the real lock (see proxy.ts); this is the door you see.
 */
export function LocationGate({ children }: { children: React.ReactNode }) {
  const started = useSyncExternalStore(nothing, isHere, () => null); // null while the page is being built on the server
  const [passed, setPassed] = useState<boolean | null>(null);
  const [code, setCode] = useState<LocateCode | null>(null);
  const [busy, setBusy] = useState(false);
  const running = useRef(false);
  const open = passed ?? started;
  const isOpen = useRef(false);
  useEffect(() => {
    isOpen.current = open === true;
  }, [open]);

  const check = useCallback(async () => {
    if (running.current) return;
    running.current = true;
    setBusy(true);
    try {
      const at = await locateMe();
      sessionStorage.setItem(LAST, String(Date.now()));
      // in another city now: start its screens fresh
      if (at.moved && isOpen.current) return window.location.reload();
      setCode(null);
      setPassed(true);
    } catch (e) {
      const c = e instanceof LocateError ? e.code : "lost";
      if (!(PASSING.includes(c) && isHere())) {
        setCode(c);
        setPassed(false);
      }
    } finally {
      running.current = false;
      setBusy(false);
    }
  }, []);
  useEffect(() => {
    if (started === null) return;
    let live = true;
    let perm: PermissionStatus | null = null;
    const due = () => Date.now() - Number(sessionStorage.getItem(LAST) ?? 0) > REFRESH_MS;
    const refresh = () => !document.hidden && isOpen.current && (due() || !isHere()) && check();
    const changed = () => {
      if (perm?.state === "denied") {
        setCode(refused(navigator.userAgent));
        setPassed(false);
      } else if (perm?.state === "granted") check();
    };
    (async () => {
      perm = await navigator.permissions?.query({ name: "geolocation" }).catch(() => null) ?? null;
      if (!live) return;
      perm?.addEventListener("change", changed);
      if (perm?.state === "denied") return changed();
      // already allowed: no need to ask again. Otherwise wait for the tap, so the phone's question makes sense
      if (perm?.state === "granted" ? !started || due() : started && due()) check();
    })();
    document.addEventListener("visibilitychange", refresh);
    const t = setInterval(refresh, 6e4);
    return () => {
      live = false;
      perm?.removeEventListener("change", changed);
      document.removeEventListener("visibilitychange", refresh);
      clearInterval(t);
    };
  }, [started, check]);

  if (open) return children;
  return (
    <main className="theme-day relative z-10 flex min-h-dvh flex-col items-center justify-center bg-bg px-6 py-10 text-center text-ink">
      <LogoPulse className="size-20" still={open === null || (code !== null && !busy)} />
      {open === false && (
        <div className="rise mt-12 w-full max-w-[360px]">
          <LocationNeeded code={code} busy={busy} onTry={check} />
          <nav className="mt-5 flex justify-center gap-6 text-[14px] font-semibold text-ink-soft">
            <Link href="/settings" className="press py-2">Your Spot account</Link>
          </nav>
        </div>
      )}
    </main>
  );
}
