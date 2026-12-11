"use client";
import { PageTransition } from "../template";

// The header and tab bar live in the layout, outside this, so they stay still
// while the screen underneath moves.
export default function Template({ children }: { children: React.ReactNode }) {
  return <PageTransition keyed>{children}</PageTransition>;
}
