"use client";

import { useEffect } from "react";
import { useLinkStatus } from "next/link";
import { Skeleton, CardSkeleton } from "./Skeleton";

// Shown by loading.tsx the moment a tab is tapped, until that screen's own code has arrived.
export function RouteSkeleton() {
  return (
    <div role="status" aria-label="Loading" className="px-4 pt-4">
      <Skeleton className="h-9 w-40" />
      <Skeleton className="mt-5 h-11 w-full rounded-full" />
      <div className="mt-5 space-y-3">
        <CardSkeleton media />
        <CardSkeleton />
        <CardSkeleton />
      </div>
    </div>
  );
}

/** Put inside a tab's <Link>: reports when that tap is waiting on a screen that was not prefetched. */
export function PendingFlag({ onPending }: { onPending: (pending: boolean) => void }) {
  const { pending } = useLinkStatus();
  useEffect(() => onPending(pending), [pending, onPending]);
  return null;
}
