"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { MapPin, Loader2 } from "lucide-react";

export type Place = { name: string; address: string; lat: number; lng: number };

// A venue text field with debounced place autocomplete (OSM, biased to the user's
// area). Self-contained styling so it drops into the composer and the create form.
export function VenueInput({
  value,
  onChange,
  onPick,
  placeholder = "Where? (venue or spot)",
  large = false,
  id,
}: {
  id?: string;
  value: string;
  onChange: (v: string) => void;
  onPick?: (p: Place) => void;
  placeholder?: string;
  /** matches the full-size form fields (create page) instead of the compact composer style */
  large?: boolean;
}) {
  const [sug, setSug] = useState<Place[]>([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const skip = useRef(false); // don't re-search right after a pick

  useEffect(() => {
    if (skip.current) {
      skip.current = false;
      return;
    }
    if (timer.current) clearTimeout(timer.current);
    const q = value.trim();
    if (q.length < 3) return; // the dropdown hides itself below 3 chars (render check)
    timer.current = setTimeout(async () => {
      setLoading(true);
      try {
        const r = await fetch(`/api/places?q=${encodeURIComponent(q)}`).then(
          (x) => x.json(),
        );
        const places: Place[] = r.places ?? [];
        setSug(places);
        setOpen(places.length > 0);
      } catch {
        setSug([]);
      } finally {
        setLoading(false);
      }
    }, 350);
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, [value]);

  return (
    <div className="relative">
      <div
        className={`flex items-center gap-2 border border-line-strong transition-[border-color,box-shadow] duration-200 focus-within:border-mint focus-within:ring-4 focus-within:ring-mint/15 ${
          large
            ? "rounded-2xl bg-bg-2 px-4 py-3"
            : "rounded-xl bg-surface-2 px-3 py-2"
        }`}
      >
        <MapPin size={15} className="shrink-0 text-mint-deep" />
        <input
          id={id}
          value={value}
          onChange={(e) => onChange(e.target.value.slice(0, 80))}
          onFocus={() => sug.length > 0 && setOpen(true)}
          placeholder={placeholder}
          className={`w-full bg-transparent text-ink ${large ? "text-[16px]" : "text-[16px]"} outline-none placeholder:text-ink-faint`}
        />
        {loading && (
          <Loader2 size={14} className="shrink-0 animate-spin text-ink-faint" />
        )}
      </div>
      <AnimatePresence>
        {open && sug.length > 0 && value.trim().length >= 3 && (
          <motion.div
            initial={{ opacity: 0, y: -4, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, scale: 0.98, transition: { duration: 0.12 } }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            className="absolute z-30 mt-1.5 max-h-64 w-full origin-top overflow-auto rounded-2xl border border-line-strong bg-surface py-1"
            style={{ boxShadow: "var(--shadow-pop)" }}
          >
            {sug.map((p, i) => (
              <button
                key={i}
                type="button"
                onClick={() => {
                  skip.current = true;
                  onChange(p.name);
                  onPick?.(p);
                  setOpen(false);
                }}
                className="press flex w-full items-start gap-2 px-3 py-2 text-left transition-colors duration-150 [@media(hover:hover)]:hover:bg-surface-2"
              >
                <MapPin size={14} className="mt-0.5 shrink-0 text-mint-deep" />
                <span className="min-w-0">
                  <span className="block truncate text-[13px] font-semibold text-ink">
                    {p.name}
                  </span>
                  {p.address && (
                    <span className="block truncate text-[11px] text-ink-faint">
                      {p.address}
                    </span>
                  )}
                </span>
              </button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
