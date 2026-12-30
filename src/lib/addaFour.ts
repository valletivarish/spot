// Four answers, four people. A poll tells you how many agreed; this finds one real person near you for each answer
// you didn't give, so today's question leaves you with a small team instead of a percentage. Client-safe.

export type Candidate = { userId: string; option: number; /** already in somebody's four */ taken: boolean; /** a friend, or someone you follow */ known: boolean };

/**
 * One person for every answer but mine. People already chosen (`kept`) stay, so your four don't change when you look again.
 * New faces come first, then people nobody has picked yet, in the order they answered. A seat nobody can fill is left out.
 */
export function fillSeats(mine: number, options: number, candidates: readonly Candidate[], kept: readonly string[] = []): Candidate[] {
  const out: Candidate[] = [];
  for (let o = 0; o < options; o++) {
    if (o === mine) continue;
    const of = candidates.filter((c) => c.option === o);
    const pick = of.find((c) => kept.includes(c.userId)) ?? [...of].sort((a, b) => Number(a.taken) - Number(b.taken) || Number(a.known) - Number(b.known))[0];
    if (pick) out.push(pick);
  }
  return out;
}

/** The first line of the invite: what each person is wanted for is the answer they gave. */
export const askLine = (from: string, answer: string, title: string) => `${from} needs your answer in their four: “${answer}”. ${title}`;
