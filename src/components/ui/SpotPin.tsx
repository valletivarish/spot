import { cn } from "@/lib/utils";

/** The Spot brand mark — a warm coral pin. Used as logo, loader, map marker. */
export function SpotPin({
  size = 28,
  className,
  solid = true,
}: {
  size?: number;
  className?: string;
  solid?: boolean;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      className={cn("inline-block", className)}
      aria-hidden
    >
      <defs>
        <linearGradient id="spotpin" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#FF7A59" />
          <stop offset="1" stopColor="#FF5A3C" />
        </linearGradient>
      </defs>
      <path
        d="M24 4C16.27 4 10 10.04 10 17.5 10 27 22 42.2 23.1 43.3a1.3 1.3 0 0 0 1.8 0C26 42.2 38 27 38 17.5 38 10.04 31.73 4 24 4Z"
        fill={solid ? "url(#spotpin)" : "none"}
        stroke={solid ? "none" : "currentColor"}
        strokeWidth={solid ? 0 : 2.5}
      />
      <circle cx="24" cy="18" r="5.5" fill={solid ? "#FFFDFB" : "currentColor"} />
    </svg>
  );
}

export function SpotWordmark({ className }: { className?: string }) {
  return (
    <span className={cn("flex items-center gap-1.5", className)}>
      <SpotPin size={24} />
      <span className="font-display text-[22px] font-extrabold tracking-tight text-ink">
        Spot
      </span>
    </span>
  );
}
