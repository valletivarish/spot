import { FILMS, type CinemaId, type Mood } from "./films";

// Adda: one question a day that people near you answer too, so an opinion becomes a reason to meet. Client-safe.
// Everything here is written for Spot. See the note on rights in films.ts before adding to it.

export type Question = { id: string; tag: string; text: string; options: string[]; /** what to do about it together */ plan: { cta: string; title: string; category: string } };

const DAY = 864e5;
/** The day in India, as a number, so the question changes at midnight there wherever the server is. */
export const dayIST = (at: number | Date = Date.now()) => Math.floor((+at + 5.5 * 3600e3) / DAY);
/** 0 = Sunday */
const weekday = (day: number) => (((day + 4) % 7) + 7) % 7;

type Ask = [text: string, options: string[], plan?: Question["plan"]];

// what to do about it together. It has to follow from the question: one about playing leads to a game, one about watching to a match
const PLAY = { cta: "Plan a cricket game", title: "Box cricket, all welcome", category: "box-cricket" };
const WATCH = { cta: "Plan to watch a match", title: "Watch the match together", category: "cafe" };
const CHAI = { cta: "Plan a chai meetup", title: "Chai with new people", category: "cafe" };
const CINEMA = { cta: "Plan a film outing", title: "Film this weekend, who's in?", category: "movie" };

const CRICKET: Ask[] = [
  ["Your side needs 20 off the last over. You?", ["We win this", "I can't look", "Nobody move from your seat", "Already switched it off"], WATCH],
  ["Which lane cricket rule did you grow up with?", ["One bounce, one hand is out", "Over the wall is out", "Whoever hits it, fetches it", "My bat, so I bat first"], PLAY],
  ["Best way to watch a big match?", ["At home, with family commentary", "At a friend's place", "In a cafe full of strangers", "On my phone, in a meeting"], WATCH],
  ["What makes a match worth your evening?", ["A last-over chase", "A slow Test on day five", "A local final with one good bat", "The snacks"], WATCH],
  ["Your colony starts a team. You are?", ["Captain, obviously", "All-rounder, in theory", "The umpire with opinions", "In charge of food"], PLAY],
];
const APPS: Ask[] = [
  ["Everyone's talking about a new app. You?", ["Had it on day one", "When a friend makes me", "After I read the reviews", "My storage is full"]],
  ["Which app would you delete from everyone's phone?", ["Short videos", "Office chat", "Food delivery", "None, let people live"]],
  ["How many apps have you not opened this year?", ["None, I'm tidy", "About ten", "I'm scared to look", "What's a home screen?"]],
];
const LIFE: Ask[] = [
  ["The plan is at 7. When do you leave home?", ["6:30, I'm that person", "7 sharp", "When I say 'almost there'", "What plan?"]],
  ["The bill comes. What's your way?", ["Exact split, app already open", "Divide it equally", "I'll get this, you get the next", "I was just going to wash my hands"]],
  ["Where does a good house party end up?", ["The kitchen", "The terrace", "The door, saying bye for an hour", "I left at ten"]],
  ["Which group chat do you never open?", ["Family good mornings", "The building's complaints", "School friends, since 2011", "Office, 'just for fun'"]],
  ["Pick one for the rest of your life", ["Strong chai", "Filter coffee", "Fresh lime soda", "Buttermilk"]],
];
const FRIDAY: Ask[] = [
  ["New film this weekend. What's your plan?", ["First day, first show", "Saturday, with everyone", "After the reviews", "When it comes home"]],
  ["It's the interval. You're getting?", ["Popcorn, the big one", "Samosa and chai", "Nothing, look at the price", "Snacks from my bag"]],
  ["Best seats in the hall?", ["Back row, middle", "Front row, for the whistles", "Aisle, for a quick exit", "Wherever my friends are"]],
];
const FILM: Record<Mood, string[]> = {
  friends: ["Your friends are over tonight. Which one goes on?", "Which one is really about your friends?"],
  love: ["Which love story still gets you?", "Which one would you watch with someone new?"],
  laugh: ["You've had a long day. Which one fixes it?", "Which one do you laugh at before the joke arrives?"],
  big: ["Which one deserves the big screen again?", "Which one do you tell everyone to watch?"],
};

/** Four films in one mood, spread over the years, so every generation finds one. Changes week to week. */
function four(cinema: CinemaId, mood: Mood, week: number): string[] {
  const all = FILMS[cinema];
  const own = all.filter((f) => f.mood === mood);
  const pool = [...own, ...all.filter((f) => f.mood !== mood && (f.mood === "big" || mood === "big"))].slice(0, Math.max(4, own.length)).sort((a, b) => a.year - b.year);
  const picked = new Set<number>();
  const step = pool.length / 4;
  for (let i = 0; i < 4; i++) {
    let at = Math.floor(i * step + (week % Math.max(1, Math.ceil(step))));
    while (picked.has(at % pool.length)) at++;
    picked.add(at % pool.length);
  }
  return [...picked].sort((a, b) => a - b).map((i) => pool[i].title);
}

/** Today's question for someone whose films are `cinema`. Everyone in that group gets the same one. */
export function questionFor(day: number, cinema: CinemaId): Question {
  const week = Math.floor((day + 4) / 7);
  const pick = <T,>(l: readonly T[], n = week) => l[((n % l.length) + l.length) % l.length];
  const of = (tag: string, [text, options, plan = CHAI]: Ask): Question => ({ id: `${day}`, tag, text, options, plan });
  const film = (mood: Mood, tag: string): Question => ({
    id: `${day}:${cinema}`, tag, text: pick(FILM[mood]), options: four(cinema, mood, week),
    plan: { ...CHAI, title: "Chai and a film argument" },
  });
  switch (weekday(day)) {
    case 0: return of("Cricket", pick(CRICKET));
    case 1: return of("Everyday", pick(LIFE));
    case 2: return film("friends", "Films about friends");
    case 3: return week % 2 ? of("Apps", pick(APPS, Math.floor(week / 2))) : of("Cricket", pick(CRICKET, Math.floor(week / 2) + 2));
    case 4: return film("love", "Love stories");
    case 5: return of("Friday films", [pick(FRIDAY)[0], pick(FRIDAY)[1], CINEMA]);
    default: return week % 2 ? film("big", "Big screen") : film("laugh", "Comedies");
  }
}

/* ---------- A smile a day ---------- */

const ANYWHERE = [
  "“Five minutes away” is not a distance. It's a hope.",
  "Every friend group has one person who books the tickets and four who say “anything is fine”.",
  "The best plans start with “let's just go for a bit” and end with breakfast.",
  "Nobody knows who the uncle at the wedding is. He knows everyone.",
  "The steel box says biscuits. It has been thread and needles since 1998.",
  "You can leave the house party, but first you must say bye at the door for forty minutes.",
  "“I'm not hungry” lasts exactly until your plate arrives.",
  "An auto driver has never once been going your way. Then you say the fare.",
  "The remote works better after you hit it. Everyone's family discovered this separately.",
  "A new city is just a place where you haven't found your chai stall yet.",
  "Your mother can find it. It was there the whole time. You looked properly.",
  "Bring one plastic chair to the terrace and you've started a meeting.",
  "The one who says “I don't dance” is on stage by the third song.",
  "“We should meet” becomes a plan only when someone says a time. Be that someone.",
];
const LOCAL: Partial<Record<CinemaId, string[]>> = {
  telugu: ["In Hyderabad, “near” is one biryani away.", "Someone says “light lunch” and the fourth pickle arrives.", "Two people disagree about biryani. Twelve join in. Nobody leaves."],
  hindi: ["“Bas do minute” is the longest unit of time ever measured.", "You asked for directions. Four people gave five different ones, all with full confidence."],
  tamil: ["The filter coffee is ready when the whole street knows it is.", "“Simple meals” and the banana leaf needs an extension."],
  kannada: ["In Bengaluru, you don't ask how far. You ask what time.", "The weather is lovely, and we'll tell you about it from inside this traffic."],
  malayalam: ["It's raining. In Kerala that's not news, that's the background music.", "You came for tea. There are now nine kinds of banana chips."],
  marathi: ["The vada pav was only to hold you till dinner. So was the second one.", "The local is full. The local is always full. One more person gets in."],
  bengali: ["The adda was meant to end at six. It didn't say which day.", "The argument is about fish. It has always been about fish."],
  punjabi: ["You said half a glass of lassi. That was half.", "The music isn't loud. The neighbours have simply been invited."],
  gujarati: ["“No sugar” means only a little sugar.", "Packed snacks for a two-hour trip. Enough for a week, in case of tunnels."],
};
export function smileFor(day: number, cinema: CinemaId): string {
  const mine = LOCAL[cinema] ?? [];
  // every third day it's from where you're from
  return day % 3 === 0 && mine.length ? mine[Math.floor(day / 3) % mine.length] : ANYWHERE[day % ANYWHERE.length];
}

/* ---------- Something to say first ---------- */

const FILMY = [
  "If this were a film, it would have started raining by now.",
  "We've matched. Somewhere, a violin just warmed up.",
  "I'd run through an airport for you, but have you seen the security line?",
  "Skip the slow motion. Chai this week?",
  "My friends are already behaving like background dancers. Say something.",
  "I had a whole speech ready. Then I saw your profile and forgot it.",
  "This is the part where one of us drops their books.",
  "No villain, no twist. Just coffee, if you're free.",
  "Every love story needs an interval. Samosa or popcorn?",
];
/** Three filmy first lines for a new match, the same three each time you open that chat. */
export function filmyLines(seed: string): string[] {
  let h = 0;
  for (const c of seed) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return [0, 1, 2].map((i) => FILMY[(h + i * 4) % FILMY.length]);
}
export const filmOpener = (title: string) => `We'd both watch ${title} again. Which scene do you wait for?`;

/* ---------- Talk: posts about a film, a match, an app ---------- */

export const TALKS = [
  { id: "film", label: "Films", about: "Which film or show?", hint: "What did you think? No spoilers, or switch on the cover below", go: "Go together", plan: (s: string) => ({ title: `Watch ${s} together`, category: "movie" }) },
  { id: "sport", label: "Cricket and sport", about: "Which match or tournament?", hint: "The catch, the call, the local final nobody else saw", go: "Watch together", plan: (s: string) => ({ title: `Watch ${s} together`, category: "cafe" }) },
  { id: "app", label: "Apps", about: "Which app or gadget?", hint: "Is it worth the storage?", go: null, plan: null },
  { id: "music", label: "Music", about: "Which song, album or gig?", hint: "Why is it stuck in your head?", go: "Go together", plan: (s: string) => ({ title: `${s}, together`, category: "weekend-plan" }) },
] as const;
export type TalkId = (typeof TALKS)[number]["id"];
export const isTalk = (x: unknown): x is TalkId => TALKS.some((t) => t.id === x);
export const talkOf = (id: string) => TALKS.find((t) => t.id === id);

export const VERDICTS = [
  { id: "yes", label: "Worth it" },
  { id: "once", label: "Good once" },
  { id: "skip", label: "Skip it" },
] as const;
export type VerdictId = (typeof VERDICTS)[number]["id"];
export const verdictLabel = (id?: string | null) => VERDICTS.find((v) => v.id === id)?.label ?? null;
/** Matches aren't reviewed; films, apps and music are. */
export const hasVerdict = (t: TalkId) => t !== "sport";

export type Talk = { kind: TalkId; about: string; verdict?: VerdictId; spoiler?: boolean };

/** What a post is about, or null when it isn't about anything we know or doesn't say what. */
export function cleanTalk(input: unknown): Talk | null {
  const t = (input ?? {}) as Record<string, unknown>;
  const about = typeof t.about === "string" ? t.about.trim().replace(/\s+/g, " ").slice(0, 60) : "";
  if (!isTalk(t.kind) || about.length < 2) return null;
  return {
    kind: t.kind,
    about,
    ...(hasVerdict(t.kind) && VERDICTS.some((v) => v.id === t.verdict) ? { verdict: t.verdict as VerdictId } : {}),
    ...(t.spoiler === true ? { spoiler: true } : {}),
  };
}
