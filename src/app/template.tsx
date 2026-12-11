"use client";

import { ViewTransition } from "react";
import { usePathname } from "next/navigation";

// Each screen is wrapped in a native view transition: the browser snapshots the old
// screen and animates it out while the new one comes in (see "page transitions" in
// globals.css). Snapshots are pseudo-elements, so nothing transforms the live page and
// fixed overlays keep their place. Browsers without view transitions just swap pages.
export function PageTransition({ children, keyed = false }: { children: React.ReactNode; keyed?: boolean }) {
  const path = usePathname();
  return (
    // keyed: inside the Friends and Dating shells a template only remounts when its first
    // segment changes, so going deeper (Plans to a plan) would not count as a new screen.
    <ViewTransition key={keyed ? path : undefined} enter="page" exit="page" default="none">
      <div className="flex min-h-dvh flex-col bg-bg">{children}</div>
    </ViewTransition>
  );
}

export default function Template({ children }: { children: React.ReactNode }) {
  return <PageTransition>{children}</PageTransition>;
}
