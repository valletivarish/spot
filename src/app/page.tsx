"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { LogoPulse } from "@/components/Logo";
import { endStaleSession } from "@/lib/staleSession";

const SHOW_MS = 1300; // long enough to read the name, short enough not to wait for

/** Opening Spot: the logo and the name, then straight in. Friends is home; Dating is reached from inside, by people who joined it. */
export default function Opening() {
  const router = useRouter();
  const [failed, setFailed] = useState(false);
  const [tries, setTries] = useState(0);

  useEffect(() => {
    let gone = false;
    const shown = new Promise((r) => setTimeout(r, SHOW_MS));
    router.prefetch("/meet");
    fetch("/api/me/profile")
      .then(async (r) => {
        if (r.status !== 401 && !r.ok) throw new Error();
        const d = r.ok ? await r.json() : null;
        await shown;
        if (gone) return;
        if (!d) return endStaleSession(); // not signed in: Welcome
        // someone who quit sign-up half way finishes it first
        router.replace(!String(d.name ?? "").trim() || !d.city ? "/onboarding" : "/meet");
      })
      .catch(() => shown.then(() => !gone && setFailed(true)));
    return () => {
      gone = true;
    };
  }, [router, tries]);

  return (
    <main className="theme-day relative z-10 flex min-h-dvh flex-col items-center justify-center bg-bg px-8 text-center text-ink">
      <LogoPulse still={failed} />
      <h1 className="logo-word mt-14 font-display text-[64px] font-semibold leading-none tracking-[-0.03em]">Spot</h1>
      {failed ? (
        <div role="alert" className="rise mt-6">
          <p className="text-[15px] text-ink-soft">No connection. Check your internet and try again.</p>
          <button onClick={() => { setFailed(false); setTries((n) => n + 1); }} className="press mt-4 h-12 rounded-full bg-mint px-7 text-[15px] font-semibold text-white">Try again</button>
        </div>
      ) : (
        <p className="logo-line mt-3 text-[16px] text-ink-soft">Find your people, wherever you are</p>
      )}
    </main>
  );
}
