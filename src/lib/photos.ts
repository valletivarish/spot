import { hashString, initials } from "./utils";

// AI-generated portraits (ChatGPT), stored in public/img/people. No real people.
// m00..m23 and f00..f07; crop the face into the upper middle so round avatars work too.
const MALE_FACES = Array.from({ length: 24 }, (_, i) => `m${String(i).padStart(2, "0")}`);
const FEMALE_FACES = Array.from({ length: 8 }, (_, i) => `f${String(i).padStart(2, "0")}`);

// The demo people each get their own face, so nobody shares one.
const PINNED: Record<string, readonly string[]> = {
  male: ["tarun", "rahul-kumar0", "arjun-reddy0", "vikram-singh0", "karthik-rao0", "rohit-verma0", "aditya-joshi0", "sanjay-gowda0", "varun-shetty0", "akash-patel0", "manish-gupta1", "nikhil-jain1", "suresh-babu1", "gaurav-malhotra1", "harsha-vardhan1", "deepak-nayak1", "vivek-anand1", "rakesh-pillai1", "yash-thakur1", "varish19", "varish97"],
  female: ["priya-sharma0", "sneha-nair0", "ananya-iyer0", "divya-menon0", "meera-krishnan0", "pooja-hegde0", "nisha-pillai0", "kavya-desai0", "riya-kapoor0", "shreya-bose1", "tanvi-shah1", "lakshmi-raghavan1", "ishita-roy1", "aishwarya-rao1", "sakshi-agarwal1", "neha-saxena1", "aparna-kamath1", "sruthi-menon1"],
};

function portraitFor(seed: string, gender?: string, small = false): string {
  const h = hashString(seed);
  const g = gender === "female" || gender === "male" ? gender : h % 2 === 0 ? "female" : "male";
  const list = g === "female" ? FEMALE_FACES : MALE_FACES;
  const pinned = PINNED[g].indexOf(seed);
  const id = list[(pinned >= 0 ? pinned : h) % list.length]; // ponytail: 8 female faces for 18 pinned women, so some repeat
  return `/img/people/${id}${small ? "-s" : ""}.webp`;
}

// Real sign-ups get a seed like "u9848012345mbx2k" (see auth/verify); demo people have name seeds.
export const isDemoSeed = (seed: unknown): seed is string => typeof seed === "string" && seed !== "" && !/^u\d{6,}/.test(seed);

/** What photoOf needs from a user row. Use as the projection when only faces are wanted. */
export const FACE_FIELDS = { name: 1, photoId: 1, avatarSeed: 1, gender: 1 } as const;
type Face = { _id?: unknown; name?: unknown; photoId?: unknown; avatarSeed?: unknown; gender?: unknown; datingPhotoIds?: unknown } | null | undefined;

export const photoUrl = (id: unknown) => `/api/photos/${String(id)}`;
/** The 320px version, for round faces and rows. */
export const smallPhotoUrl = (id: unknown) => `${photoUrl(id)}?s=1`;

const TONES = ["#0a8b4b", "#b4552d", "#2f6f8f", "#8a4b7d", "#8a6a12", "#4d5bb0"];
/** Initials on a plain colour, as an image URL, for people who haven't added a photo. */
export function initialsPhoto(name: unknown): string {
  const n = typeof name === "string" ? name.trim() : "";
  const text = (initials(n) || "?").replace(/[<>&"']/g, "");
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" preserveAspectRatio="xMidYMid slice"><rect width="100" height="100" fill="${TONES[hashString(n) % TONES.length]}"/><text x="50" y="51" dy=".35em" text-anchor="middle" font-family="system-ui,sans-serif" font-size="38" font-weight="600" fill="#fff">${text}</text></svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

/** Someone's face on Friends: their own photo, a stock portrait for demo people, else initials. Never a made-up face for a real person. */
export function photoOf(u: Face): string {
  if (u?.photoId) return smallPhotoUrl(u.photoId);
  if (isDemoSeed(u?.avatarSeed)) return portraitFor(u.avatarSeed, u.gender as string | undefined, true);
  return initialsPhoto(u?.name);
}

/** Their Dating photos, first one is the card. Kept apart from the Friends photo. */
export function datingPhotosOf(u: Face): string[] {
  const own = Array.isArray(u?.datingPhotoIds) ? u.datingPhotoIds.map(photoUrl) : [];
  if (own.length) return own;
  return isDemoSeed(u?.avatarSeed) ? [portraitFor(u.avatarSeed, u.gender as string | undefined)] : [];
}
export const datingPhotoOf = (u: Face): string => datingPhotosOf(u)[0] ?? initialsPhoto(u?.name);
