import { hashString } from "./utils";

// Activity covers are real Unsplash photos (Unsplash license), cropped and colour-graded into public/img/covers. Business and street photos are curated Unsplash
// photos (Unsplash license) of places and food; swap for uploaded photos in production.
// Values are Unsplash image ids: https://images.unsplash.com/photo-<id>

/** Activity categories (src/config/categories.json) with two graded photo covers, public/img/covers/<id>.webp and <id>-1.webp, each with a small "-s" size and a 1200x630 JPEG in public/img/og for link previews. */
export const ACTIVITY_COVERS: ReadonlySet<string> = new Set(["box-cricket", "football", "badminton", "pickleball", "tennis", "basketball", "running", "cycling", "gym", "yoga", "swimming", "gaming", "board-games", "esports", "study", "book-club", "cafe", "networking", "music-jam", "hiking", "photography-walk", "weekend-plan", "trip", "movie"]);

/** Business category id (BUSINESS_CATEGORIES in src/lib/marketing.ts, plus grocery/delivery) -> photos. */
export const BUSINESS_PHOTOS: Record<string, readonly string[]> = {
  restaurant: ["1585937421612-70a008356fbe", "1682862279256-b2a9e4f3d22c", "1589778655375-3e622a9fc91c"],
  cafe: ["1770739538932-433941c1267e", "1751956066306-c5684cbcf385", "1521017432531-fbd92d768814"],
  pub: ["1779591211763-7a54431e16ab", "1675419092955-3dfff1351e01", "1532634922-8fe0b757fb13"],
  cloudkitchen: ["1622021142947-da7dedc7c39a", "1721637713270-5470ea1d6389", "1723967052599-93403a001bb1"],
  bakery: ["1608198093002-ad4e005484ec", "1568254183919-78a4f43a2877", "1566698629409-787a68fc5724"],
  qsr: ["1568901346375-23c9450c58cd", "1561758033-d89a9ad46330", "1601050690597-df0568f70950", "1589302168068-964664d93dc0"],
  fine_dining: ["1663530761401-15eefb544889", "1514326640560-7d063ef2aed5", "1731941465921-eb4285693713"],
  dessert: ["1758910536889-43ce7b3199fd", "1778448806852-db6a837fa98f", "1695568181363-af5c78f4d059"],
  juice_tea: ["1762708156343-26472227daeb", "1619581073186-5b4ae1b0caad", "1693302050215-66ae33076745"],
  icecream: ["1497034825429-c343d7c6a68f", "1629385701021-fcd568a743e8", "1782149461714-0b033e08c15f"],
  foodtruck: ["1769019401093-38f564d6408a", "1621334721541-370a13974de8", "1765850259234-9f93380dc29d"],
  gym: ["1689877020200-403d8542d95d", "1778828494354-9b717d36dc99", "1758875569612-94d5e0f1a35f"],
  salon: ["1634449571010-02389ed0f9b0", "1605497788044-5a32c7078486", "1600948836101-f9ffda59d250"],
  retail: ["1441984904996-e0b6ba687e04", "1767968037382-8eb9c564339f", "1525562723836-dca67a71d5f1"],
  clinic: ["1758691462878-6edc3d3da1be", "1758691462123-8a17ae95d203", "1758691463582-11aea602cd4a"],
  grocery: ["1789829075175-138297d0409f", "1596776572010-93e181f9fc07", "1635774855717-0aec182f92cc"],
  delivery: ["1617347454431-f49d7ff5c3b1", "1607130232670-52123ba5be5c", "1727890193720-c1f19c60e966"],
};

/** Indian streets at dusk for anything without its own photo. They stand in for any city, so no landmarks and nobody in close-up. */
export const NEIGHBOURHOOD_PHOTOS: readonly string[] = [
  "1760782066513-efa92ad79646",
  "1589820745206-c6b6d3602361",
];

const url = (id: string, w: number) => `https://images.unsplash.com/photo-${id}?w=${w}&q=70&auto=format&fit=crop`;
const pick = (list: readonly string[] | undefined, seed: string) => {
  const l = list?.length ? list : NEIGHBOURHOOD_PHOTOS;
  return l[hashString(seed) % l.length];
};

const activityCover = (category: string, seed: string) => `${category}${hashString(seed) % 2 ? "-1" : ""}`;

/** The same cover cropped for link previews: 1200x630, and a JPEG because not every chat app reads WebP. */
export const ogCoverFor = (category: string, seed: string) =>
  ACTIVITY_COVERS.has(category) ? `/img/og/${activityCover(category, seed)}.jpg` : `https://images.unsplash.com/photo-${pick(NEIGHBOURHOOD_PHOTOS, seed)}?w=1200&h=630&q=75&fm=jpg&fit=crop`;

/** Deterministic cover for an activity/group/recap of `category`, keyed on a stable seed (coverSeed, photoSeed, id). */
// Activities use the covers above; anything else (city, neighbourhood) gets an Unsplash street scene.
export function coverFor(category: string, seed: string, w = 1200): string {
  if (ACTIVITY_COVERS.has(category)) return `/img/covers/${activityCover(category, seed)}${w <= 240 ? "-s" : ""}.webp`;
  return url(pick(NEIGHBOURHOOD_PHOTOS, seed), w);
}

/** Deterministic photo for a business or ad of `category` (bizType), keyed on a stable seed. */
export function businessPhotoFor(category: string, seed: string, w = 800): string {
  return url(pick(BUSINESS_PHOTOS[category], seed), w);
}

/** An ad's photo: what the business is, else the activity it's about. Only then a street scene, which can have strangers in it. */
export function adPhotoFor(category: string, interests: unknown, seed: string, w = 800): string {
  const about = Array.isArray(interests) ? interests.find((x) => ACTIVITY_COVERS.has(x)) : undefined;
  return !BUSINESS_PHOTOS[category] && about ? coverFor(about, seed, w) : businessPhotoFor(category, seed, w);
}

/** A cover URL from the API shrunk for a thumbnail: the 240px file for local covers, w=240 for stock photos. */
export const smallCover = (u: string) => u.startsWith("/img/covers/") ? u.replace(/(-s)?\.webp$/, "-s.webp") : u.replace(/([?&])w=\d+/, "$1w=240");
