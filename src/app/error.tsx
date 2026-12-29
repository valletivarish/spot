"use client";

import { useEffect } from "react";
import Link from "next/link";

/** A screen crashed. The rest of the app is fine, so offer another go and a way home. */
export default function ErrorScreen({ error, retry }: { error: Error & { digest?: string }; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);
  return (
    <main className="theme-day relative z-10 flex min-h-dvh flex-col items-center justify-center bg-bg px-6 text-center">
      <h1 className="font-display text-[28px] font-semibold text-ink">This screen didn&apos;t load</h1>
      <p className="mt-1 max-w-[32ch] text-[14px] text-ink-soft">Something broke on our side. Try again, and if it keeps happening go back home.</p>
      <button onClick={retry} className="press mt-5 h-12 rounded-full bg-mint px-6 text-[15px] font-semibold text-white">
        Try again
      </button>
      <Link href="/" className="mt-4 py-1 text-[14px] font-semibold text-ink-soft underline underline-offset-4">
        Back to Spot
      </Link>
      {error.digest && <p className="mt-6 text-[12px] text-ink-faint">Error code {error.digest}</p>}
    </main>
  );
}
