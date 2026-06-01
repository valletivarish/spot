import { cn } from "@/lib/utils";
import { CategoryIcon } from "./CategoryIcon";

/**
 * Category cover — a solid category colour with a single line-icon
 * watermark (no emoji). `id` renders the category glyph; `emoji` is a fallback.
 */
export function CategoryCover({
  color,
  emoji,
  id,
  className,
  label,
  rounded = "rounded-2xl",
  iconSize = 84,
}: {
  color: string;
  emoji?: string;
  id?: string;
  className?: string;
  label?: string;
  rounded?: string;
  iconSize?: number;
}) {
  return (
    <div
      className={cn("relative overflow-hidden", rounded, className)}
      style={{
        background: color,
      }}
    >
      <span className="absolute -right-2 -bottom-2 text-white/90" aria-hidden>
        {id ? (
          <CategoryIcon id={id} size={iconSize} />
        ) : (
          <span style={{ fontSize: iconSize * 0.8 }}>{emoji}</span>
        )}
      </span>
      {label && (
        <span className="absolute left-3 top-3 rounded-full bg-black/20 px-2 py-1 text-xs font-bold text-white backdrop-blur-sm">{label}</span>
      )}
    </div>
  );
}
