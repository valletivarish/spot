// Loading placeholders that echo the shape of the content they stand in for.
// Use in place of full-screen spinners: <ListSkeleton /> for feeds/lists,
// <Skeleton className="h-4 w-1/2" /> for one-off shapes.

export function Skeleton({ className = "" }: { className?: string }) {
  return <div aria-hidden className={`skeleton ${/\brounded-/.test(className) ? "" : "rounded-xl "}${className}`} />;
}

export function CardSkeleton({ media = false }: { media?: boolean }) {
  return (
    <div className="rounded-3xl border border-line bg-surface p-4" style={{ boxShadow: "var(--shadow-card)" }}>
      {media && <Skeleton className="mb-3 h-36 w-full rounded-2xl" />}
      <div className="flex items-center gap-3">
        <Skeleton className="size-11 shrink-0 rounded-2xl" />
        <div className="flex-1 space-y-2">
          <Skeleton className="h-3.5 w-2/3" />
          <Skeleton className="h-3 w-1/3" />
        </div>
      </div>
    </div>
  );
}

export function ListSkeleton({ count = 4, media = false, className = "" }: { count?: number; media?: boolean; className?: string }) {
  return (
    <div role="status" aria-label="Loading" className={`space-y-3 px-4 pt-4 ${className}`}>
      {Array.from({ length: count }, (_, i) => (
        <CardSkeleton key={i} media={media && i === 0} />
      ))}
    </div>
  );
}
