import { hashString } from "./utils";

// Deterministic, gender-aware real-face portraits until users upload their own.
// pravatar.cc serves consistent high-res (600px) real headshots keyed on a stable
// index. The index lists below were hand-classified by gender from the full set of
// 70 (adults only: no children/teens, no obscured or ambiguous faces) so a seed
// always resolves to a crisp, correctly-gendered face - sharp even on the
// full-bleed dating cards (randomuser's 128px thumbnails were too soft upscaled).
const MALE_FACES = [8, 11, 12, 13, 14, 18, 50, 53, 54, 59, 60];
const FEMALE_FACES = [5, 9, 15, 16, 19, 20, 21, 23, 25, 26, 27, 28, 29, 30, 32, 34, 35, 36, 37, 38, 40, 42, 43, 44, 45, 46, 47, 49];

export function portraitFor(seed: string, gender?: string): string {
  const h = hashString(seed);
  const list = gender === "female" ? FEMALE_FACES : gender === "male" ? MALE_FACES : h % 2 === 0 ? FEMALE_FACES : MALE_FACES;
  const img = list[h % list.length];
  return `https://i.pravatar.cc/600?img=${img}`;
}
