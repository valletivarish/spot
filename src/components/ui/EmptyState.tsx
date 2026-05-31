import { SpotPin } from "./SpotPin";

export function EmptyState({
  title,
  hint,
  icon,
  action,
}: {
  title: string;
  hint?: string;
  icon?: React.ReactNode;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center px-8 py-16 text-center">
      <div className="mb-4 grid size-16 place-items-center rounded-2xl bg-surface-2">
        {icon ?? <SpotPin size={34} />}
      </div>
      <h3 className="font-display text-lg font-bold text-ink">{title}</h3>
      {hint && <p className="mt-1.5 max-w-[18rem] text-sm text-ink-soft">{hint}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
