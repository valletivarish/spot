import { cn } from "@/lib/utils";

type Tone = "default" | "coral" | "green" | "amber" | "dusk" | "ink";

const tones: Record<Tone, string> = {
  default: "bg-surface-2 text-ink-soft",
  coral: "bg-coral-soft text-coral-ink",
  green: "bg-green-soft text-green-ink",
  amber: "bg-amber-soft text-[#9a5a16] dark:text-amber",
  dusk: "bg-dusk-soft text-dusk",
  ink: "bg-ink text-paper",
};

export function Tag({
  tone = "default",
  className,
  children,
  icon,
}: {
  tone?: Tone;
  className?: string;
  children: React.ReactNode;
  icon?: React.ReactNode;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold leading-none",
        tones[tone],
        className
      )}
    >
      {icon}
      {children}
    </span>
  );
}
