// Which groups to suggest first, and the one-line reason shown on the card.
// Three signals, in order of how much they say about whether you'd go:
//   friends already in it > it's something you're into > it meets close to you.

export type GroupSignals = {
  interest: boolean; // the group's activity is one of your interests
  km: number | null; // from you to where it meets; null when either is unknown
  friendNames: string[]; // your friends who are members
};

export function groupScore(s: GroupSignals): number {
  let score = 0;
  score += Math.min(s.friendNames.length, 3) * 5;
  if (s.interest) score += 4;
  // close beats far, but distance alone never outweighs an interest
  if (s.km != null) score += Math.max(0, 3 - s.km / 3);
  return score;
}

/** One short reason, the strongest one: "Meera and 1 friend are in it", "You're into Running", "2.1 km away". */
export function groupReason(s: GroupSignals, category: string): string | null {
  const [first, ...rest] = s.friendNames;
  if (first) return rest.length ? `${first} and ${rest.length} ${rest.length === 1 ? "friend" : "friends"} are in it` : `${first} is in it`;
  if (s.interest) return `You're into ${category}`;
  if (s.km != null && s.km <= 10) return s.km < 1 ? "Meets right by you" : `Meets ${s.km} km away`;
  return null;
}
