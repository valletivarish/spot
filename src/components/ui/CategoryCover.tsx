import { cn } from "@/lib/utils";

/**
 * Self-contained category cover — a warm gradient derived from the category
 * color with a large watermark emoji. No network images, never broken.
 */
export function CategoryCover({
  color,
  emoji,
  className,
  label,
  rounded = "rounded-2xl",
}: {
  color: string;
  emoji: string;
  className?: string;
  label?: string;
  rounded?: string;
}) {
  return (
    <div
      className={cn("relative overflow-hidden", rounded, className)}
      style={{
        background: `linear-gradient(140deg, color-mix(in srgb, ${color} 78%, white) 0%, ${color} 100%)`,
      }}
    >
      <div
        className="absolute inset-0 opacity-25"
        style={{
          backgroundImage:
            "radial-gradient(circle at 20% 20%, rgba(255,255,255,0.5), transparent 45%)",
        }}
      />
      <span
        className="absolute -right-2 -bottom-3 select-none leading-none drop-shadow"
        style={{ fontSize: "clamp(48px, 40%, 96px)" }}
        aria-hidden
      >
        {emoji}
      </span>
      {label && (
        <span className="absolute left-3 top-3 rounded-full bg-black/15 px-2 py-1 text-xs font-bold text-white backdrop-blur-sm">
          {label}
        </span>
      )}
    </div>
  );
}
