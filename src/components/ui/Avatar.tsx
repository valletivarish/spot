import { avatarGradient, initials, cn } from "@/lib/utils";
import { BadgeCheck } from "lucide-react";

export function Avatar({
  name,
  seed,
  size = 40,
  verified,
  className,
  ring,
}: {
  name: string;
  seed?: string;
  size?: number;
  verified?: boolean;
  className?: string;
  ring?: boolean;
}) {
  const g = avatarGradient(seed || name);
  const fontSize = Math.round(size * 0.38);
  return (
    <span
      className={cn("relative inline-flex shrink-0 items-center justify-center rounded-full text-white font-semibold", ring && "ring-2 ring-surface", className)}
      style={{ width: size, height: size, background: g.css, fontSize }}
    >
      <span className="drop-shadow-sm">{initials(name)}</span>
      {verified && (
        <BadgeCheck
          className="absolute -bottom-0.5 -right-0.5 rounded-full bg-surface text-coral"
          size={Math.max(14, size * 0.36)}
          strokeWidth={2.5}
        />
      )}
    </span>
  );
}

/** Overlapping avatar stack for "X going". */
export function AvatarStack({
  people,
  max = 4,
  size = 28,
}: {
  people: { name: string; seed?: string }[];
  max?: number;
  size?: number;
}) {
  const shown = people.slice(0, max);
  return (
    <div className="flex items-center">
      {shown.map((p, i) => (
        <span key={i} style={{ marginLeft: i === 0 ? 0 : -size * 0.32 }}>
          <Avatar name={p.name} seed={p.seed} size={size} ring />
        </span>
      ))}
    </div>
  );
}
