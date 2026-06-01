"use client";

import { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

const iso = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const DOW = ["S", "M", "T", "W", "T", "F", "S"];

export function MiniCalendar({ value, onChange }: { value: string; onChange: (iso: string) => void }) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const sel = value ? new Date(value + "T00:00:00") : today;
  const [view, setView] = useState(new Date(sel.getFullYear(), sel.getMonth(), 1));

  const year = view.getFullYear();
  const month = view.getMonth();
  const firstDow = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const cells: (Date | null)[] = [];
  for (let i = 0; i < firstDow; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(new Date(year, month, d));
  const canPrev = new Date(year, month, 1) > new Date(today.getFullYear(), today.getMonth(), 1);

  return (
    <div className="rounded-2xl border border-line bg-surface p-3">
      <div className="mb-2 flex items-center justify-between">
        <button
          disabled={!canPrev}
          onClick={() => setView(new Date(year, month - 1, 1))}
          className="grid size-8 place-items-center rounded-full text-ink-soft hover:bg-surface-2 disabled:opacity-30"
        >
          <ChevronLeft size={18} />
        </button>
        <span className="font-display font-bold text-ink">
          {view.toLocaleDateString("en-US", { month: "long", year: "numeric" })}
        </span>
        <button
          onClick={() => setView(new Date(year, month + 1, 1))}
          className="grid size-8 place-items-center rounded-full text-ink-soft hover:bg-surface-2"
        >
          <ChevronRight size={18} />
        </button>
      </div>
      <div className="grid grid-cols-7 gap-1 text-center">
        {DOW.map((d, i) => (
          <span key={i} className="text-[11px] font-bold text-ink-faint">{d}</span>
        ))}
        {cells.map((d, i) =>
          d === null ? (
            <span key={i} />
          ) : (
            (() => {
              const past = d < today;
              const isSel = iso(d) === value;
              return (
                <button
                  key={i}
                  disabled={past}
                  onClick={() => onChange(iso(d))}
                  className={cn(
                    "mx-auto grid size-9 place-items-center rounded-full text-sm font-semibold transition-colors",
                    isSel ? "bg-coral text-white" : past ? "text-ink-faint/40" : "text-ink hover:bg-surface-2"
                  )}
                >
                  {d.getDate()}
                </button>
              );
            })()
          )
        )}
      </div>
    </div>
  );
}
