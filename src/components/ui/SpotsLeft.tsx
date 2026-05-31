import { cn } from "@/lib/utils";

/**
 * Signature scarcity element. Renders a row of "spot" dots (taken vs open)
 * with a live count — the FOMO hook from strategy §2.5. Pure CSS, server-safe.
 */
export function SpotsLeft({
  capacity,
  going,
  className,
}: {
  capacity: number;
  going: number;
  className?: string;
}) {
  const left = Math.max(0, capacity - going);
  const full = left === 0;
  const almost = !full && left <= Math.max(1, Math.ceil(capacity * 0.25));

  // Dots for small capacities; a compact bar for larger ones.
  const showDots = capacity <= 10;

  return (
    <div className={cn("flex items-center gap-2", className)}>
      {showDots ? (
        <div className="flex items-center gap-1" aria-hidden>
          {Array.from({ length: capacity }).map((_, i) => (
            <span
              key={i}
              className={cn(
                "size-1.5 rounded-full",
                i < going ? "bg-coral" : "bg-line-strong"
              )}
            />
          ))}
        </div>
      ) : (
        <div className="h-1.5 w-16 overflow-hidden rounded-full bg-line-strong" aria-hidden>
          <div
            className="h-full rounded-full bg-coral"
            style={{ width: `${Math.min(100, (going / capacity) * 100)}%` }}
          />
        </div>
      )}
      <span
        className={cn(
          "whitespace-nowrap text-xs font-bold tabular-nums",
          full ? "text-ink-faint" : almost ? "text-coral-ink" : "text-ink-soft"
        )}
      >
        {full ? "Full" : `${left} spot${left === 1 ? "" : "s"} left`}
      </span>
    </div>
  );
}
