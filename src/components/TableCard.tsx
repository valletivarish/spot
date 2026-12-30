"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import type { Again } from "./MeetAgain";
import { TableRing } from "./TableRing";

type T = { again?: Again | null; available: boolean; phase: "open" | "drawn" | "revealed"; joined: unknown; question: string; table: { seats: number; people?: { photo: string }[]; venue?: { name: string } | null } | null };

/** The Saturday Table on Home. Says only what's new for you, and steps aside when it isn't for you this week. */
export function TableCard() {
  const [t, setT] = useState<T | null | undefined>(undefined); // undefined while loading
  useEffect(() => {
    fetch("/api/meet/table").then((r) => r.json()).then((d) => setT(d?.available || d?.again ? d : null)).catch(() => setT(null));
  }, []);
  // hold its place while it loads, so the page below doesn't jump
  if (t === undefined) return <div aria-hidden className="skeleton mx-4 mt-5 h-[222px] rounded-[28px]" />;
  const ask = t?.again?.state === "ask" ? t.again : null;
  if (!t || (!ask && !t.available) || (!ask && t.phase !== "open" && !t.table)) return null;

  const [title, line, cta] = ask
    ? ["Who would you see again?", "Pick privately. They only find out if they picked you too", "Choose"]
    : t.table
    ? t.table.people
      ? ["Your table is revealed", `Today at 5 pm${t.table.venue ? `, ${t.table.venue.name}` : ""}`, "See who's coming"]
      : ["Your table is set", `${t.table.seats} of you. You get clues now, names on Saturday at 10 am`, "Read the clues"]
    : t.joined
      ? ["You're in for Saturday", "Clues about your table come Friday at 8 pm", "Change your answer"]
      : ["Meet a table of strangers", "Saturday, 5 pm. A few people you'd get on with. You won't know who until that morning", "I'm curious"];

  return (
    <Link href="/meet/table" className="press rise mx-4 mt-5 flex items-center gap-4 overflow-hidden rounded-[28px] bg-hero p-5 text-white" style={{ boxShadow: "var(--shadow-pop)" }}>
      <span className="min-w-0 flex-1">
        <span className="block text-[12px] font-semibold text-white/65">The Saturday Table</span>
        <span className="mt-1 block font-display text-[21px] font-semibold leading-tight">{title}</span>
        <span className="mt-1.5 block text-[13px] leading-snug text-white/75">{line}</span>
        <span className="mt-3 inline-flex h-9 items-center rounded-full bg-white px-4 text-[13.5px] font-semibold text-[#0f1a14]">{cta}</span>
      </span>
      <TableRing seats={ask ? ask.people.length + 1 : (t.table?.seats ?? 5)} faces={(ask ? ask.people : t.table?.people)?.map((p) => p.photo)} size={112} />
    </Link>
  );
}
