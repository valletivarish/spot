import type { ReactElement } from "react";
import {
  Footprints, Bike, Dumbbell, Flower2, Waves, Gamepad2, Dices, GraduationCap,
  BookOpen, Coffee, Users, Music, Mountain, Camera, Sparkles, Activity, Plane, Clapperboard,
} from "lucide-react";

// Non-sport categories map to lucide icons.
const LUCIDE: Record<string, typeof Activity> = {
  running: Footprints, cycling: Bike, gym: Dumbbell, yoga: Flower2, swimming: Waves,
  gaming: Gamepad2, esports: Gamepad2, "board-games": Dices, study: GraduationCap,
  "book-club": BookOpen, cafe: Coffee, networking: Users, "music-jam": Music,
  hiking: Mountain, "photography-walk": Camera, "weekend-plan": Sparkles, trip: Plane, movie: Clapperboard,
};

function S({ size, children }: { size: number; children: React.ReactNode }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      {children}
    </svg>
  );
}

// Custom minimal glyphs for the racket/ball sports lucide doesn't ship.
const CUSTOM: Record<string, (s: number) => ReactElement> = {
  "box-cricket": (s) => (<S size={s}><path d="M7 17 16.5 7.5" /><path d="m14.5 5.5 4 4-2 2-4-4z" /><circle cx="6.5" cy="17.5" r="2.2" /></S>),
  football: (s) => (<S size={s}><circle cx="12" cy="12" r="9" /><path d="m12 7.5 3.2 2.3-1.2 3.7h-4L8.8 9.8z" /></S>),
  badminton: (s) => (<S size={s}><path d="m4 20 6.5-6.5" /><path d="m11 13 2.5-7.5 5 5L11 13z" /><path d="m13.5 5.5 5 5" /></S>),
  tennis: (s) => (<S size={s}><circle cx="12" cy="12" r="9" /><path d="M5 6.5c3.5 3 3.5 8 0 11M19 6.5c-3.5 3-3.5 8 0 11" /></S>),
  basketball: (s) => (<S size={s}><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3v18" /><path d="M5.8 5.8c3.2 3.2 9.2 3.2 12.4 0M5.8 18.2c3.2-3.2 9.2-3.2 12.4 0" /></S>),
  pickleball: (s) => (<S size={s}><circle cx="9.5" cy="9.5" r="5.5" /><path d="M13.5 13.5 19 19" /><circle cx="18.5" cy="6.5" r="1.6" /></S>),
};

export function CategoryIcon({ id, size = 20, className }: { id: string; size?: number; className?: string }) {
  const custom = CUSTOM[id];
  if (custom) return <span className={className} style={{ display: "inline-flex" }}>{custom(size)}</span>;
  const L = LUCIDE[id] ?? Activity;
  return <L size={size} className={className} />;
}
