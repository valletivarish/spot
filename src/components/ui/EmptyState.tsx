import { SpotPin } from "./SpotPin";

export function EmptyState({
  title,
  hint,
  icon,
  action,
  secondary,
}: {
  title: string;
  hint?: string;
  icon?: React.ReactNode;
  action?: React.ReactNode;
  secondary?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center px-8 py-16 text-center">
      {/* On-brand location ping: concentric coral rings around the mark. */}
      <div className="relative mb-5 grid size-20 place-items-center">
        <span className="ping-ring absolute inset-0 rounded-full border border-coral/40" aria-hidden />
        <span className="ping-ring-2 absolute inset-0 rounded-full border border-coral/40" aria-hidden />
        <span className="absolute inset-1.5 rounded-full bg-coral-soft" aria-hidden />
        <span className="relative grid size-14 place-items-center rounded-2xl bg-surface shadow-[var(--shadow-sm)]">
          {icon ?? <SpotPin size={30} />}
        </span>
      </div>
      <h3 className="font-display text-xl font-extrabold text-ink">{title}</h3>
      {hint && <p className="mt-2 max-w-[19rem] text-sm leading-relaxed text-ink-soft">{hint}</p>}
      {(action || secondary) && (
        <div className="mt-5 flex flex-col items-center gap-2.5">
          {action}
          {secondary}
        </div>
      )}
    </div>
  );
}
