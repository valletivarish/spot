"use client";

import Link from "next/link";
import { rememberNext } from "@/lib/nextPath";

/** Sign up or sign in, then land on this plan instead of the home screen. */
export function JoinCta({ id, over, city }: { id: string; over: boolean; city?: string }) {
  return (
    <div className="fixed inset-x-0 bottom-0 mx-auto max-w-[440px] bg-gradient-to-t from-bg via-bg/95 to-transparent px-5 pb-[max(1rem,env(safe-area-inset-bottom))] pt-6">
      {over ? (
        <p className="pb-2 text-center text-[14px] text-ink-soft">This plan has ended. There&apos;s plenty more on Spot.</p>
      ) : null}
      <Link
        href="/welcome"
        onClick={() => rememberNext(`/meet/plans/${id}`)}
        className="press flex h-14 w-full items-center justify-center rounded-2xl bg-mint text-[17px] font-semibold text-white"
        style={{ boxShadow: "var(--shadow-mint)" }}
      >
        {over ? `See what's on in ${city || "your city"}` : "Join on Spot"}
      </Link>
      <p className="mt-2 text-center text-[12.5px] text-ink-faint">Free. Sign in with your phone number.</p>
    </div>
  );
}
