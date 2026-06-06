import { hashString } from "./utils";

// Deterministic, gender-aware real-face portraits until users upload their own.
// randomuser.me serves consistent gendered portraits keyed on a stable seed.
export function portraitFor(seed: string, gender?: string): string {
  const n = hashString(seed) % 100;
  const set =
    gender === "female" ? "women" : gender === "male" ? "men" : hashString(seed) % 2 === 0 ? "women" : "men";
  return `https://randomuser.me/api/portraits/${set}/${n}.jpg`;
}
