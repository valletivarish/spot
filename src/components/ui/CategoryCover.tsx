import { cn } from "@/lib/utils";
import { CategoryIcon } from "./CategoryIcon";

/**
 * Category cover — a deep gradient with a dotted texture and a single line-icon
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
        background: `linear-gradient(145deg, color-mix(in srgb, ${color} 72%, white) 0%, ${color} 68%, color-mix(in srgb, ${color} 72%, black) 130%)`,
      }}
    >
      <div className="absolute inset-0 opacity-30" style={{ backgroundImage: "radial-gradient(circle at 18% 14%, rgba(255,255,255,0.55), transparent 42%)" }} />
      <div className="absolute inset-0 opacity-[0.13]" style={{ backgroundImage: "radial-gradient(rgba(255,255,255,0.95) 1px, transparent 1.4px)", backgroundSize: "13px 13px" }} />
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
