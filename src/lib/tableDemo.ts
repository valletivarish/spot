import type { Db } from "mongodb";
import { QUESTIONS, phaseAt, questionFor, roundAt } from "./table";
import { isDemoSeed } from "./photos";

// Demo people who say yes to this week's table, so a developer can see it work alone.
// The draw leaves them out in production: a real person must never turn up to meet someone who doesn't exist.
const ANSWERS: Record<(typeof QUESTIONS)[number], string[]> = {
  "What's your most controversial biryani opinion?": ["The potato is the best part", "Raita ruins it", "Veg biryani is real and I'll fight for it", "It's better cold, the next morning", "Leg piece is overrated", "Mirchi ka salan is the actual star", "One plate is never for two people", "I'd pick pulao. Sorry"],
  "What can you talk about for an hour without stopping?": ["Why trains beat flights", "Every Mahesh Babu film, ranked", "Cricket stats nobody asked for", "My cat's personality", "Bad UX in apps I use daily", "Old Telugu songs", "How to make proper filter coffee", "Conspiracy theories, for fun"],
  "What's something people always get wrong about you?": ["I look serious, I'm not", "I'm shy, not rude", "They think I'm from Bangalore", "That I like early mornings", "I can actually cook", "That I'm good at maths", "I talk a lot once I start", "They guess my age wrong"],
  "What's a small thing that makes your whole day better?": ["A window seat", "First chai before anyone's up", "No traffic at Biodiversity", "A dog saying hello", "Rain when I'm indoors", "Finding money in old jeans", "A song I'd forgotten", "When the lift is already there"],
  "What did you want to be when you were ten?": ["A bus conductor, for the whistle", "Astronaut, obviously", "A villain in a movie", "Pilot, until I got airsick", "The person who names paint colours", "A wicketkeeper", "A detective", "Tall"],
  "Which place in this city do you never get tired of?": ["Durgam Cheruvu at night", "Any Irani cafe", "KBR at six in the morning", "The lanes behind Charminar", "Sunday book market in Koti", "My own terrace", "Necklace Road in the rain", "Shilparamam, don't judge"],
};

export async function signUpDemo(d: Db, now = new Date()): Promise<number> {
  const round = roundAt(now);
  if (phaseAt(round, now) !== "open") return 0;
  const city = "Hyderabad"; // where the demo people live
  const people = (await d.collection("users").find({ city, roles: { $ne: "founder" } }, { projection: { avatarSeed: 1, gender: 1 } }).sort({ _id: 1 }).toArray()).filter((u) => isDemoSeed(u.avatarSeed));
  // four women and four men
  const picked = [...people.filter((u) => u.gender === "female").slice(0, 4), ...people.filter((u) => u.gender === "male").slice(0, 4)];
  const answers = ANSWERS[questionFor(round.key)];
  for (const [i, u] of picked.entries()) {
    const userId = String(u._id);
    await d.collection<{ _id: string }>("tableSignups").updateOne(
      { _id: `${round.key}:${userId}` },
      { $setOnInsert: { round: round.key, city, userId, pref: "any", answer: answers[i], createdAt: now } },
      { upsert: true },
    );
  }
  return picked.length;
}
