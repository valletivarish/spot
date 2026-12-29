"use client";

/** A load failed (not "missing"): say so and offer another go. Same card the Home feed uses. */
export function RetryCard({ title = "Couldn't load this", onRetry, className = "mx-4" }: { title?: string; onRetry: () => void; className?: string }) {
  return (
    <div role="alert" className={`rise ${className} rounded-3xl bg-surface px-6 py-8 text-center`} style={{ boxShadow: "var(--shadow-card)" }}>
      <p className="font-display text-lg font-semibold text-ink">{title}</p>
      <p className="mt-1 text-[13px] text-ink-soft">Check your connection and try again.</p>
      <button onClick={onRetry} className="press mt-4 inline-flex h-11 items-center rounded-full bg-mint px-5 text-[14px] font-semibold text-white">
        Try again
      </button>
    </div>
  );
}
