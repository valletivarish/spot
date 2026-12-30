// Films people grew up with, by the cinema they belong to. Client-safe.
//
// RIGHTS: only a film's name and year are used, which nobody owns. Never add dialogues, lyrics, posters, stills,
// or an actor's or comedian's name or face: those belong to someone. The same goes for league and team names in
// the app's own words. People can write what they like in their own posts, as anywhere.

export const CINEMAS = [
  { id: "telugu", label: "Telugu", also: "Tollywood" },
  { id: "hindi", label: "Hindi", also: "Bollywood" },
  { id: "tamil", label: "Tamil", also: "Kollywood" },
  { id: "kannada", label: "Kannada", also: "Sandalwood" },
  { id: "malayalam", label: "Malayalam", also: "Mollywood" },
  { id: "marathi", label: "Marathi", also: "Marathi cinema" },
  { id: "bengali", label: "Bengali", also: "Bengali cinema" },
  { id: "punjabi", label: "Punjabi", also: "Pollywood" },
  { id: "gujarati", label: "Gujarati", also: "Dhollywood" },
  { id: "world", label: "World", also: "Everywhere else" },
] as const;
export type CinemaId = (typeof CINEMAS)[number]["id"];
export const isCinema = (x: unknown): x is CinemaId => CINEMAS.some((c) => c.id === x);
export const cinemaOf = (id: CinemaId) => CINEMAS.find((c) => c.id === id)!;

export const MOODS = [
  { id: "friends", label: "Friends" },
  { id: "love", label: "Love" },
  { id: "laugh", label: "Comedy" },
  { id: "big", label: "Big feelings" },
] as const;
export type Mood = (typeof MOODS)[number]["id"];

export type Film = { title: string; year: number; mood: Mood };

const F = (mood: Mood, list: [string, number][]): Film[] => list.map(([title, year]) => ({ title, year, mood }));

export const FILMS: Record<CinemaId, Film[]> = {
  telugu: [
    ...F("friends", [["Happy Days", 2007], ["Life Is Beautiful", 2012], ["Ee Nagaraniki Emaindhi", 2018], ["RRR", 2022]]),
    ...F("love", [["Maro Charitra", 1978], ["Geethanjali", 1989], ["Tholi Prema", 1998], ["Arya", 2004], ["Bommarillu", 2006], ["Pelli Choopulu", 2016], ["Sita Ramam", 2022]]),
    ...F("laugh", [["Missamma", 1955], ["Mayabazar", 1957], ["Gundamma Katha", 1962], ["Aha Naa-Pellanta!", 1987], ["Kshana Kshanam", 1991], ["Nuvvu Naaku Nachav", 2001], ["Jathi Ratnalu", 2021]]),
    ...F("big", [["Sankarabharanam", 1980], ["Jagadeka Veerudu Athiloka Sundari", 1990], ["Baahubali: The Beginning", 2015], ["Balagam", 2023]]),
  ],
  hindi: [
    ...F("friends", [["Anand", 1971], ["Sholay", 1975], ["Dil Chahta Hai", 2001], ["Rang De Basanti", 2006], ["3 Idiots", 2009], ["Zindagi Na Milegi Dobara", 2011]]),
    ...F("love", [["Mughal-e-Azam", 1960], ["Dilwale Dulhania Le Jayenge", 1995], ["Kuch Kuch Hota Hai", 1998], ["Jab We Met", 2007], ["Yeh Jawaani Hai Deewani", 2013]]),
    ...F("laugh", [["Chupke Chupke", 1975], ["Gol Maal", 1979], ["Jaane Bhi Do Yaaro", 1983], ["Andaz Apna Apna", 1994], ["Hera Pheri", 2000], ["Munna Bhai M.B.B.S.", 2003]]),
    ...F("big", [["Lagaan", 2001], ["Queen", 2013], ["Dangal", 2016], ["12th Fail", 2023]]),
  ],
  tamil: [
    ...F("friends", [["Thalapathi", 1991], ["Friends", 2001], ["Boys", 2003], ["Chennai 600028", 2007], ["Nanban", 2012]]),
    ...F("love", [["Mouna Ragam", 1986], ["Alai Payuthey", 2000], ["Minnale", 2001], ["Vinnaithaandi Varuvaayaa", 2010], ["96", 2018]]),
    ...F("laugh", [["Kadhalikka Neramillai", 1964], ["Michael Madana Kama Rajan", 1990], ["Panchathanthiram", 2002], ["Boss Engira Bhaskaran", 2010], ["Soodhu Kavvum", 2013]]),
    ...F("big", [["Nayakan", 1987], ["Baashha", 1995], ["Ghilli", 2004], ["Vikram", 2022]]),
  ],
  kannada: [
    ...F("friends", [["Kirik Party", 2016], ["777 Charlie", 2022], ["Hostel Hudugaru Bekagiddare", 2023]]),
    ...F("love", [["America America", 1995], ["Mungaru Male", 2006], ["Milana", 2007], ["Googly", 2013], ["Lucia", 2013]]),
    ...F("laugh", [["Ganeshana Maduve", 1990], ["Su From So", 2025]]),
    ...F("big", [["Bangaarada Manushya", 1972], ["Nagarahaavu", 1972], ["Om", 1995], ["Ulidavaru Kandanthe", 2014], ["K.G.F: Chapter 1", 2018], ["Kantara", 2022]]),
  ],
  malayalam: [
    ...F("friends", [["Nadodikkattu", 1987], ["In Harihar Nagar", 1990], ["Classmates", 2006], ["Bangalore Days", 2014], ["Manjummel Boys", 2024]]),
    ...F("love", [["Chemmeen", 1965], ["Niram", 1999], ["Thattathin Marayathu", 2012], ["Om Shanti Oshana", 2014], ["Premam", 2015]]),
    ...F("laugh", [["Ramji Rao Speaking", 1989], ["Godfather", 1991], ["Thenmavin Kombath", 1994], ["Aavesham", 2024]]),
    ...F("big", [["Kireedam", 1989], ["Manichitrathazhu", 1993], ["Drishyam", 2013], ["Kumbalangi Nights", 2019]]),
  ],
  marathi: [
    ...F("friends", [["Duniyadari", 2013], ["Jhimma", 2021], ["Baipan Bhaari Deva", 2023]]),
    ...F("love", [["Pinjra", 1972], ["Mumbai-Pune-Mumbai", 2010], ["Timepass", 2014], ["Sairat", 2016], ["Ved", 2022]]),
    ...F("laugh", [["Dhoom Dhadaka", 1985], ["Ashi Hi Banwa Banwi", 1988], ["De Dhakka", 2008], ["Ventilator", 2016]]),
    ...F("big", [["Shwaas", 2004], ["Natarang", 2010], ["Elizabeth Ekadashi", 2014], ["Natsamrat", 2016]]),
  ],
  bengali: [
    ...F("friends", [["Goopy Gyne Bagha Byne", 1969], ["Aranyer Din Ratri", 1970], ["Open Tee Bioscope", 2015]]),
    ...F("love", [["Harano Sur", 1957], ["Saptapadi", 1961], ["Bela Seshe", 2015], ["Praktan", 2016]]),
    ...F("laugh", [["Sharey Chuattor", 1953], ["Basanta Bilap", 1973], ["Bhooter Bhabishyat", 2012]]),
    ...F("big", [["Pather Panchali", 1955], ["Sonar Kella", 1974], ["Autograph", 2010], ["Chander Pahar", 2013]]),
  ],
  punjabi: [
    ...F("friends", [["Yaar Anmulle", 2011], ["Chal Mera Putt", 2019]]),
    ...F("love", [["Chann Pardesi", 1981], ["Jee Aayan Nu", 2002], ["Angrej", 2015], ["Lahoriye", 2017], ["Qismat", 2018]]),
    ...F("laugh", [["Carry On Jatta", 2012], ["Jatt & Juliet", 2012], ["Nikka Zaildar", 2016], ["Honsla Rakh", 2021]]),
    ...F("big", [["Punjab 1984", 2014], ["Ardaas", 2016], ["Sajjan Singh Rangroot", 2018]]),
  ],
  gujarati: [
    ...F("friends", [["Bey Yaar", 2014], ["Chhello Divas", 2015], ["Shu Thayu?", 2018]]),
    ...F("love", [["Love Ni Bhavai", 2017], ["Sharato Lagu", 2018]]),
    ...F("laugh", [["Kevi Rite Jaish", 2012], ["Fakt Mahilao Maate", 2022], ["Jhamkudi", 2024]]),
    ...F("big", [["Bhavni Bhavai", 1980], ["Reva", 2018], ["Hellaro", 2019], ["Chaal Jeevi Laiye!", 2019]]),
  ],
  world: [
    ...F("friends", [["The Shawshank Redemption", 1994], ["Toy Story", 1995], ["The Fellowship of the Ring", 2001], ["The Intouchables", 2011]]),
    ...F("love", [["Casablanca", 1942], ["Roman Holiday", 1953], ["Before Sunrise", 1995], ["Titanic", 1997]]),
    ...F("laugh", [["Modern Times", 1936], ["Home Alone", 1990], ["Groundhog Day", 1993], ["The Hangover", 2009]]),
    ...F("big", [["Forrest Gump", 1994], ["Spirited Away", 2001], ["Interstellar", 2014], ["Parasite", 2019]]),
  ],
};

/** Every generation has its films: the shelf can be read by era too. */
export const ERAS = [
  { id: "golden", label: "Before 1980", from: 0, to: 1979 },
  { id: "tape", label: "80s and 90s", from: 1980, to: 1999 },
  { id: "disc", label: "2000s", from: 2000, to: 2009 },
  { id: "now", label: "2010 on", from: 2010, to: 9999 },
] as const;
export type EraId = (typeof ERAS)[number]["id"];

const STATE_CINEMA: Record<string, CinemaId> = {
  Telangana: "telugu", "Andhra Pradesh": "telugu", "Tamil Nadu": "tamil", Puducherry: "tamil", Karnataka: "kannada", Kerala: "malayalam", Lakshadweep: "malayalam",
  Maharashtra: "marathi", Goa: "hindi", "West Bengal": "bengali", Tripura: "bengali", Punjab: "punjabi", Chandigarh: "punjabi", Gujarat: "gujarati",
};
// Mumbai and Pune fill up with people from everywhere, and Hindi is what they share
const CITY_CINEMA: Record<string, CinemaId> = { Mumbai: "hindi", Pune: "hindi", Chandigarh: "hindi" };

/**
 * Whose films to start with: what they picked; else the language they speak (the local one first, if they speak it);
 * else where they live. It's only a first guess, and one tap changes it.
 */
export function cinemaFor(p: { cinema?: unknown; languages?: string[]; city?: string; state?: string }): CinemaId {
  if (isCinema(p.cinema)) return p.cinema;
  const here = CITY_CINEMA[p.city ?? ""] ?? STATE_CINEMA[p.state ?? ""];
  const spoken = (p.languages ?? []).map((l) => (l === "Urdu" ? "hindi" : l.toLowerCase())).filter(isCinema);
  if (spoken.length) return here && spoken.includes(here) ? here : spoken[0];
  return here ?? "hindi";
}

export const MAX_FILMS = 5;
const key = (t: string) => t.toLowerCase().replace(/[^\p{L}\p{N}\p{M}]/gu, "");

/** Up to five film names, from the shelf or their own words, no repeats. */
export function cleanFilms(input: unknown): string[] {
  if (!Array.isArray(input)) return [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const x of input) {
    const t = typeof x === "string" ? x.trim().replace(/\s+/g, " ").slice(0, 60) : "";
    if (!key(t) || seen.has(key(t))) continue;
    seen.add(key(t));
    out.push(t);
    if (out.length === MAX_FILMS) break;
  }
  return out;
}

/** The films two people would both watch again. */
export function sharedFilms(a: unknown, b: unknown): string[] {
  const theirs = new Set(cleanFilms(b).map(key));
  return cleanFilms(a).filter((t) => theirs.has(key(t)));
}
