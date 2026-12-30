/**
 * Seed a living Hyderabad: people, plans, crews, rooms and friendships spread across
 * the city's neighbourhoods, from Gachibowli to the Old City. Run with: pnpm seed
 * Uses the native MongoDB driver directly (no @/ alias) so it runs under tsx.
 */
import { fillDemoPeople } from "../src/lib/demoPeople";
import { signUpDemo } from "../src/lib/tableDemo";
import { fillAddaDemo } from "../src/lib/addaDemo";
import { ObjectId } from "mongodb";
import { getDb } from "../src/lib/db";
import { isLocalDb } from "../src/lib/localDb";
import { demoDetails } from "../src/lib/datingSeed";
import { FLAG_DEFS } from "../src/lib/flags";
import { cadenceLabel } from "../src/app/meet/groups/rhythm";

// ---- time helpers: build instants that render at the intended IST time ----
const IST = 5.5 * 3600e3;
const istMidnightToday = Math.floor((Date.now() + IST) / 86400e3) * 86400e3 - IST;
const at = (dayOffset: number, hour: number, min = 0) =>
  new Date(istMidnightToday + dayOffset * 86400e3 + hour * 3600e3 + min * 60e3);
const ago = (mins: number) => new Date(Date.now() - mins * 60e3);
const rand = (n: number) => Math.floor(Math.random() * n);
const pick = <T>(arr: T[]) => arr[rand(arr.length)];
const sample = <T>(arr: T[], k: number) => {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) { const j = rand(i + 1); [a[i], a[j]] = [a[j], a[i]]; }
  return a.slice(0, Math.min(k, a.length));
};
const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const jitter = (c: [number, number], r = 0.04): [number, number] => [c[0] + (Math.random() - 0.5) * r, c[1] + (Math.random() - 0.5) * r];
const nextDow = (target: number): number => {
  const todayIstDow = new Date(istMidnightToday + 12 * 3600e3).getUTCDay();
  return (target - todayIstDow + 7) % 7 || 7;
};

const PEOPLE: { name: string; g: "male" | "female" }[] = [
  { name: "Rahul Kumar", g: "male" }, { name: "Priya Sharma", g: "female" }, { name: "Arjun Reddy", g: "male" }, { name: "Sneha Nair", g: "female" },
  { name: "Vikram Singh", g: "male" }, { name: "Ananya Iyer", g: "female" }, { name: "Karthik Rao", g: "male" }, { name: "Divya Menon", g: "female" },
  { name: "Rohit Verma", g: "male" }, { name: "Meera Krishnan", g: "female" }, { name: "Aditya Joshi", g: "male" }, { name: "Pooja Hegde", g: "female" },
  { name: "Sanjay Gowda", g: "male" }, { name: "Nisha Pillai", g: "female" }, { name: "Varun Shetty", g: "male" }, { name: "Kavya Desai", g: "female" },
  { name: "Akash Patel", g: "male" }, { name: "Riya Kapoor", g: "female" }, { name: "Manish Gupta", g: "male" }, { name: "Shreya Bose", g: "female" },
  { name: "Nikhil Jain", g: "male" }, { name: "Tanvi Shah", g: "female" }, { name: "Suresh Babu", g: "male" }, { name: "Lakshmi Raghavan", g: "female" },
  { name: "Gaurav Malhotra", g: "male" }, { name: "Ishita Roy", g: "female" }, { name: "Harsha Vardhan", g: "male" }, { name: "Aishwarya Rao", g: "female" },
  { name: "Deepak Nayak", g: "male" }, { name: "Sakshi Agarwal", g: "female" }, { name: "Vivek Anand", g: "male" }, { name: "Neha Saxena", g: "female" },
  { name: "Rakesh Pillai", g: "male" }, { name: "Aparna Kamath", g: "female" }, { name: "Yash Thakur", g: "male" }, { name: "Sruthi Menon", g: "female" },
  { name: "Naveen Teja", g: "male" }, { name: "Bhavana Rao", g: "female" }, { name: "Kiran Kumar", g: "male" }, { name: "Swathi Reddy", g: "female" },
];

// Spot is Hyderabad-first: one city, many neighbourhoods.
const CITY_DEFS = [
  {
    city: "Hyderabad",
    nbs: [
      { name: "Gachibowli", c: [78.3489, 17.4401] as [number, number] },
      { name: "Madhapur", c: [78.3915, 17.4483] as [number, number] },
      { name: "Hitech City", c: [78.3756, 17.4453] as [number, number] },
      { name: "Kondapur", c: [78.3618, 17.4615] as [number, number] },
      { name: "Jubilee Hills", c: [78.4072, 17.4316] as [number, number] },
      { name: "Banjara Hills", c: [78.4376, 17.4156] as [number, number] },
      { name: "Kukatpally", c: [78.4011, 17.4849] as [number, number] },
      { name: "Begumpet", c: [78.4672, 17.4447] as [number, number] },
      { name: "Secunderabad", c: [78.4983, 17.4399] as [number, number] },
      { name: "Khairatabad", c: [78.4636, 17.4126] as [number, number] },
      { name: "Charminar", c: [78.4747, 17.3616] as [number, number] },
    ],
    venues: [
      { name: "PlayPro Turf, Gachibowli", type: "turf", nb: "Gachibowli" },
      { name: "Box Cricket Arena, Kondapur", type: "turf", nb: "Kondapur" },
      { name: "Pullela Gopichand Academy", type: "court", nb: "Gachibowli" },
      { name: "Kukatpally Indoor Courts", type: "court", nb: "Kukatpally" },
      { name: "KBR National Park", type: "park", nb: "Jubilee Hills" },
      { name: "Durgam Cheruvu Lake", type: "park", nb: "Madhapur" },
      { name: "Necklace Road, Hussain Sagar", type: "park", nb: "Khairatabad" },
      { name: "Cult.fit Madhapur", type: "gym", nb: "Madhapur" },
      { name: "Roastery Coffee House", type: "cafe", nb: "Banjara Hills" },
      { name: "Nimrah Cafe, Charminar", type: "cafe", nb: "Charminar" },
      { name: "Hash Gaming, Hitech City", type: "gaming", nb: "Hitech City" },
      { name: "T-Hub, Raidurg", type: "cowork", nb: "Hitech City" },
      { name: "Lingampally Station (bus pickup)", type: "meetpoint", nb: "Kukatpally" },
    ],
  },
];

const ALL_CATS = ["box-cricket", "football", "badminton", "pickleball", "tennis", "basketball", "running", "cycling", "gym", "yoga", "gaming", "board-games", "esports", "study", "book-club", "cafe", "networking", "music-jam", "hiking", "photography-walk", "weekend-plan"];
const SPORT_CATS = new Set(["box-cricket", "football", "badminton", "pickleball", "tennis", "basketball", "running", "cycling", "gym", "esports", "hiking"]);
const skillFor = (cat: string) => (SPORT_CATS.has(cat) ? pick(["casual", "intermediate", "competitive"]) : cat === "study" ? pick(["beginner", "intermediate", "advanced"]) : "all-levels");
const CAT_DEF: Record<string, { cap: number; dur: number }> = {
  "box-cricket": { cap: 12, dur: 90 }, football: { cap: 10, dur: 90 }, badminton: { cap: 4, dur: 60 }, pickleball: { cap: 4, dur: 60 },
  tennis: { cap: 4, dur: 60 }, basketball: { cap: 10, dur: 90 }, running: { cap: 20, dur: 60 }, cycling: { cap: 15, dur: 120 },
  gym: { cap: 4, dur: 60 }, yoga: { cap: 12, dur: 60 }, gaming: { cap: 6, dur: 120 }, "board-games": { cap: 6, dur: 120 },
  esports: { cap: 10, dur: 180 }, study: { cap: 5, dur: 120 }, "book-club": { cap: 8, dur: 90 }, cafe: { cap: 6, dur: 90 },
  networking: { cap: 20, dur: 120 }, "music-jam": { cap: 6, dur: 120 }, hiking: { cap: 15, dur: 300 }, "photography-walk": { cap: 10, dur: 120 }, "weekend-plan": { cap: 8, dur: 180 },
};

// vn pins a plan to one venue when the title names the place.
const ACT_TEMPLATES: { title: string; cat: string; vt: string; vn?: string; day: number; hour: number; women?: boolean; rec?: string }[] = [
  { title: "Sunday Box Cricket", cat: "box-cricket", vt: "turf", day: nextDow(0), hour: 7, rec: "weekly" },
  { title: "Saturday 7s Football", cat: "football", vt: "turf", day: nextDow(6), hour: 17 },
  { title: "Evening Badminton Doubles", cat: "badminton", vt: "court", day: 1, hour: 19, rec: "weekly" },
  { title: "Women's Badminton Social", cat: "badminton", vt: "court", day: 2, hour: 18, women: true },
  { title: "Durgam Cheruvu Sunrise Run", cat: "running", vt: "park", vn: "Durgam Cheruvu Lake", day: nextDow(0), hour: 6, rec: "weekly" },
  { title: "KBR Park Tempo Run", cat: "running", vt: "park", vn: "KBR National Park", day: 3, hour: 6 },
  { title: "Necklace Road Night Ride", cat: "cycling", vt: "park", vn: "Necklace Road, Hussain Sagar", day: nextDow(6), hour: 21 },
  { title: "Leg Day Buddies", cat: "gym", vt: "gym", day: 1, hour: 7 },
  { title: "Pickleball Open Play", cat: "pickleball", vt: "court", day: 2, hour: 20 },
  { title: "Valorant LAN Night", cat: "esports", vt: "gaming", day: nextDow(5), hour: 19 },
  { title: "Catan & Irani Chai Night", cat: "board-games", vt: "cafe", day: nextDow(6), hour: 18, rec: "weekly" },
  { title: "Old City Photo Walk: Charminar to Laad Bazaar", cat: "photography-walk", vt: "cafe", vn: "Nimrah Cafe, Charminar", day: nextDow(0), hour: 7 },
  { title: "Coffee & Co-working", cat: "cafe", vt: "cafe", day: 0, hour: 10 },
  { title: "Hitech City Founders Meetup", cat: "networking", vt: "cowork", vn: "T-Hub, Raidurg", day: nextDow(4), hour: 18 },
  { title: "Ananthagiri Hills Day Trek", cat: "hiking", vt: "park", vn: "Lingampally Station (bus pickup)", day: nextDow(6), hour: 5 },
  { title: "Telugu & English Book Club", cat: "book-club", vt: "cafe", day: 4, hour: 19 },
];
const GROUP_TEMPLATES = [
  { name: "Sunday Box Cricket Crew", cat: "box-cricket", days: ["sun"], time: "07:00", nb: "Gachibowli" },
  { name: "Badminton Club", cat: "badminton", days: ["tue", "thu"], time: "19:00", nb: "Kukatpally" },
  { name: "Lake Runners", cat: "running", days: ["sun", "wed"], time: "06:00", nb: "Madhapur" },
  { name: "Board Game Adda", cat: "board-games", days: ["sat"], time: "18:00", nb: "Banjara Hills" },
];
const POST_TEXTS = [
  "Just moved to Gachibowli for a new job. Anyone up for badminton this week?",
  "Knee acting up after football, good physio near Madhapur?",
  "Best Irani chai + Osmania biscuit spot that isn't packed at 6pm? Go.",
  "New in Hyderabad and don't know anyone yet. Where do people hang out on weekends?",
  "Cafe hopping in Jubilee Hills this Saturday, who's in?",
  "Durgam Cheruvu at sunrise is unreal. Running crew, I'm joining you next week.",
  "Haleem season can't come soon enough. Old City food walk when it does?",
];
const COMMENT_TEXTS = ["Count me in!", "What time exactly?", "Is it beginner friendly?", "Did this last week, loved it.", "Can I bring a +1?", "Where do we meet?", "I'm in.", "See you there.", "First timer, is that ok?", "How many spots left?"];
const VIBE_DEFS = [
  { title: "New to Hyderabad", topic: "Just moved here" },
  { title: "Tonight's cricket plans", topic: "box-cricket" },
  { title: "Weekend trek ideas", topic: "hiking" },
  { title: "Biryani debates", topic: "Paradise vs Bawarchi vs Shah Ghouse" },
  { title: "Hitech City after work", topic: "networking" },
];

async function main() {
  // this wipes every collection, so it only runs on this machine's database unless told otherwise
  if (!isLocalDb(process.env.MONGODB_URI || "mongodb://localhost:27017/spot") && process.env.SEED_WIPE_REMOTE !== "yes")
    throw new Error("MONGODB_URI is not a local database. The seed deletes everything in it. Set SEED_WIPE_REMOTE=yes if you really mean to.");
  const d = await getDb();
  console.log("Connected. Clearing collections…");
  for (const n of ["users", "venues", "activities", "groups", "posts", "comments", "vibes", "vibeMessages", "recaps", "chats", "messages", "reports", "blocks", "flags", "config", "audit", "businesses", "sponsorships", "offers", "redemptions", "ads", "notifications", "friendships", "convos", "planMessages", "datingLikes", "datingMatches", "planMutes", "adEvents", "walletTransactions", "photos", "tables", "tableRounds", "tableSignups", "tableAgain", "addaVotes", "follows"])
    await d.collection(n).deleteMany({});

  const allUsers: any[] = [];
  const allVenues: any[] = [];
  const allActivities: any[] = [];
  const allGroups: any[] = [];
  const allPosts: any[] = [];
  const allVibes: any[] = [];
  const allRecaps: any[] = [];
  const allComments: any[] = [];

  // Founder, Gachibowli. Login: 9000000001 / 123456.
  const founder = {
    _id: new ObjectId(), phone: "9000000001", name: "Tarun", username: "tarun",
    bio: "Founder of Spot. Building the place where weekend plans actually happen.",
    gender: "male", avatarSeed: "tarun", datingJoinedAt: new Date(), datingDetails: demoDetails("tarun", "male"), neighborhood: "Gachibowli", city: "Hyderabad",
    location: { type: "Point", coordinates: jitter([78.3489, 17.4401]) }, interests: ["box-cricket", "badminton", "gaming", "cafe"],
    skills: [{ category: "box-cricket", level: "intermediate" }, { category: "badminton", level: "casual" }],
    availability: ["weekend-morning", "weekday-evening"], verification: "id", attended: 23, organized: 11, noShows: 0,
    hostRating: 4.9, ratingCount: 18, badges: ["founding-member", "captain"], streak: 7, cohorts: ["early-access"], roles: ["founder"],
    createdAt: ago(90 * 1440), profileComplete: 100,
  };
  allUsers.push(founder);

  CITY_DEFS.forEach((cd, ci) => {
    const geo = (nb: string) => { const n = cd.nbs.find((x) => x.name === nb) ?? cd.nbs[0]; return { type: "Point" as const, coordinates: jitter(n.c) }; };
    const people = PEOPLE; // one city, everyone in it

    const users = people.map((p, i) => {
      const nb = pick(cd.nbs).name;
      const interests = sample(ALL_CATS, 2 + rand(3));
      return {
        _id: new ObjectId(), phone: `9${ci}${String(1000000 + i).padStart(8, "0")}`.slice(0, 12),
        name: p.name, username: slug(p.name) + ci + (rand(90) + 10), bio: pick(["New here, looking for my people.", "Weekend sports + weekday chai.", "Here to play, not to scroll.", "Runner. Reader. Ramen.", ""]),
        gender: p.g, avatarSeed: slug(p.name) + ci, neighborhood: nb, city: cd.city, location: geo(nb), interests,
        skills: interests.map((c) => ({ category: c, level: skillFor(c) })), availability: sample(["weekday-morning", "weekday-evening", "weekend-morning", "weekend-evening"], 2),
        verification: pick(["phone", "phone", "phone", "photo", "id"]), attended: rand(40), organized: rand(8), noShows: rand(3),
        hostRating: 4 + Math.random(), ratingCount: rand(30), badges: sample(["founding-member", "regular", "captain", "early-bird"], rand(3)),
        streak: rand(12), cohorts: [], roles: [], createdAt: ago(rand(60) * 1440), profileComplete: 60 + rand(41),
        datingDetails: demoDetails(slug(p.name) + ci, p.g),
        datingJoinedAt: ago(rand(30) * 1440), // demo people are all in Dating; real people opt in
      };
    });
    const cityUsers = ci === 0 ? [founder, ...users] : users;
    allUsers.push(...users);

    const venues = cd.venues.map((v) => ({ _id: new ObjectId(), name: v.name, type: v.type, address: `${v.name}, ${v.nb}, ${cd.city}`, neighborhood: v.nb, city: cd.city, location: geo(v.nb), photoSeed: slug(v.name), amenities: [] }));
    allVenues.push(...venues);
    const venueByType = (t: string) => venues.filter((v) => v.type === t);

    // Nobody can be at two plans at once (the app enforces it), so seed attendees the same way.
    const busy = new Map<string, [number, number][]>();
    const free = (u: { _id: ObjectId }, s0: number, e0: number) => !(busy.get(String(u._id)) ?? []).some(([s1, e1]) => s0 < e1 && s1 < e0);
    const activities = ACT_TEMPLATES.map((s) => {
      const def = CAT_DEF[s.cat] ?? { cap: 8, dur: 90 };
      const venue = venues.find((v) => v.name === s.vn) ?? pick(venueByType(s.vt).length ? venueByType(s.vt) : venues);
      const organizer = pick(cityUsers);
      const goingCount = Math.min(def.cap, Math.max(2, Math.round(def.cap * (0.45 + Math.random() * 0.6))));
      const s0 = +at(s.day, s.hour);
      const e0 = s0 + def.dur * 60e3;
      const attendees = sample(cityUsers.filter((u) => free(u, s0, e0)), goingCount);
      for (const u of attendees) busy.set(String(u._id), [...(busy.get(String(u._id)) ?? []), [s0, e0]]);
      return {
        _id: new ObjectId(), title: s.title, description: pick(["All welcome, friendly and on time.", "Regular crew + new faces. Come say hi!", "We split teams fairly. Bring your energy.", "Beginners encouraged. We'll show you the ropes."]),
        category: s.cat, organizerId: organizer._id, venueId: venue._id, venueName: venue.name, neighborhood: venue.neighborhood, city: cd.city, location: venue.location,
        startAt: at(s.day, s.hour), durationMins: def.dur, capacity: def.cap, skillLevel: skillFor(s.cat), womenOnly: !!s.women, access: "public",
        recurrence: s.rec ?? "once", rsvps: attendees.map((u) => ({ userId: String(u._id), status: "in", at: ago(rand(2000)) })), coverSeed: slug(s.title) + ci, status: "active", createdAt: ago(rand(5000)),
      };
    });
    allActivities.push(...activities);

    const groups = GROUP_TEMPLATES.map((g) => {
      const nb = g.nb;
      const memberUsers = sample(cityUsers, 8 + rand(28));
      return {
        _id: new ObjectId(), name: `${nb} ${g.name}`, slug: slug(`${cd.city}-${nb}-${g.name}`), category: g.cat, neighborhood: nb, city: cd.city,
        description: `${g.name} in ${nb}, ${cd.city}, we meet ${cadenceLabel(g.days, g.time)}. Show up, be a regular.`,
        coverSeed: slug(`${cd.city}-${g.name}`), access: "open", womenOnly: false,
        members: memberUsers.map((u, i) => ({ userId: String(u._id), role: i === 0 ? "admin" : "member", joinedAt: ago(rand(40000)), attendance: rand(20) })),
        recurringDays: g.days, recurringTime: g.time, createdAt: ago(rand(60000)),
      };
    });
    allGroups.push(...groups);

    allPosts.push(...POST_TEXTS.map((t) => {
      const author = pick(cityUsers);
      const pid = new ObjectId();
      const createdAt = ago(rand(4320));
      const nc = rand(5); // real comments, count matches docs
      for (let k = 0; k < nc; k++)
        allComments.push({ _id: new ObjectId(), postId: String(pid), authorId: String(pick(cityUsers)._id), text: pick(COMMENT_TEXTS), createdAt: ago(rand(2000)) });
      return { _id: pid, authorId: String(author._id), kind: "text", text: t, neighborhood: author.neighborhood, city: cd.city, likes: sample(cityUsers, rand(25)).map((u) => String(u._id)), commentCount: nc, scope: "nearby", createdAt };
    }));
    allVibes.push(...VIBE_DEFS.map((v) => {
      const host = pick(cityUsers);
      return { _id: new ObjectId(), title: `${v.title}`, topic: v.topic, hostId: host._id, neighborhood: host.neighborhood, city: cd.city, access: "public", participants: sample(cityUsers, 4 + rand(40)).map((u) => String(u._id)), active: true, createdAt: ago(rand(180)) };
    }));
    allRecaps.push(...sample(activities, 3).map((a) => {
      const author = pick(cityUsers);
      return { _id: new ObjectId(), authorId: author._id, activityId: a._id, groupId: (a as { groupId?: ObjectId }).groupId, caption: pick(["What a session.", "Same time next week?", "New crew, instant friends.", "Sweaty but worth it."]), photoSeed: slug(a.title) + "-recap" + ci, neighborhood: a.neighborhood, city: cd.city, likes: sample(cityUsers, rand(25)).map((u) => u._id), createdAt: ago(rand(3000)) };
    }));
  });

  await d.collection("users").insertMany(allUsers);
  await d.collection("venues").insertMany(allVenues);
  await d.collection("activities").insertMany(allActivities);
  await d.collection("groups").insertMany(allGroups);
  await d.collection("posts").insertMany(allPosts);
  if (allComments.length) await d.collection("comments").insertMany(allComments);
  await d.collection("vibes").insertMany(allVibes);
  await d.collection("recaps").insertMany(allRecaps);

  // Plan chats: a few plans already have people sorting out the details.
  const CHAT_LINES = ["Where exactly do we meet?", "Main gate, I'll be in a blue tee.", "Running 5 min late, start without me!", "Anyone coming from Kondapur? Can share an auto.", "Bringing an extra racket if someone needs one.", "See you all there."];
  const planMessages: Record<string, unknown>[] = [];
  // (not the hike: its host keeps that chat to announcements, below)
  for (const a of sample(allActivities.filter((x) => x.category !== "hiking"), 6)) {
    const going = (a.rsvps as { userId: string }[]).map((r) => r.userId);
    CHAT_LINES.slice(0, 2 + rand(4)).forEach((text, k) =>
      planMessages.push({ planId: String(a._id), fromId: pick(going), text, createdAt: ago(240 - k * 30) }),
    );
  }
  if (planMessages.length) await d.collection("planMessages").insertMany(planMessages);
  // One plan where the host keeps the chat to announcements.
  const announce = allActivities.find((a) => a.category === "hiking");
  if (announce) {
    await d.collection("activities").updateOne({ _id: announce._id }, { $set: { chatMode: "host" } });
    await d.collection("planMessages").insertOne({ planId: String(announce._id), fromId: String(announce.organizerId), text: "Bus leaves Lingampally 5:15 sharp. Carry 2L water and good shoes.", createdAt: ago(90) });
  }

  // Friendships: the founder has a few friends, a few requests waiting, and one sent.
  // Everyone else gets a handful of friends too, so "mutual friends" means something.
  const pair = (a: ObjectId, b: ObjectId) => [String(a), String(b)].sort();
  type Who = { _id: ObjectId };
  const friendships = new Map<string, Record<string, unknown>>();
  const befriend = (a: Who, b: Who, status: "accepted" | "pending", requester: Who = a) => {
    if (String(a._id) === String(b._id)) return;
    const members = pair(a._id, b._id);
    const k = members.join(":");
    if (friendships.has(k)) return;
    const createdAt = ago(rand(30 * 1440));
    friendships.set(k, { _id: new ObjectId(), members, requesterId: String(requester._id), status, createdAt, ...(status === "accepted" ? { respondedAt: createdAt } : {}) });
  };
  const others = allUsers.filter((u) => u !== founder);
  const [fFriends, fIncoming, fOutgoing] = [others.slice(0, 7), others.slice(7, 10), others.slice(10, 11)];
  fFriends.forEach((u) => befriend(founder, u, "accepted"));
  fIncoming.forEach((u) => befriend(u, founder, "pending", u));
  fOutgoing.forEach((u) => befriend(founder, u, "pending", founder));
  for (const u of others) for (const v of sample(others, 3)) befriend(u, v, "accepted");
  await d.collection("friendships").insertMany([...friendships.values()]);

  // Link recurring activities to matching groups within the same city
  for (const a of allActivities) {
    if (a.recurrence !== "once") {
      const g = allGroups.find((gr) => gr.category === a.category && gr.city === a.city);
      if (g) await d.collection("activities").updateOne({ _id: a._id }, { $set: { groupId: g._id } });
    }
  }

  // Businesses (long-vision "marketing" layer, surfaced only when flagged)
  const bizGeo = (city: string, nb: string) => {
    const cd = CITY_DEFS.find((x) => x.city === city);
    const n = cd?.nbs.find((x) => x.name === nb) ?? cd?.nbs[0];
    return n ? { type: "Point" as const, coordinates: jitter(n.c) } : undefined;
  };
  // Food-first business taxonomy ids (matches BUSINESS_CATEGORIES in lib/marketing).
  const CAT2BIZ: Record<string, string> = { gym: "gym", cafe: "cafe", "box-cricket": "other", gaming: "other", badminton: "other", restaurant: "restaurant", pub: "pub" };
  const businesses = [
    { name: "Chutneys, Jubilee Hills", category: "restaurant", nb: "Jubilee Hills", city: "Hyderabad", tier: "premium" },
    { name: "Concu, Jubilee Hills", category: "cafe", nb: "Jubilee Hills", city: "Hyderabad", tier: "pro" },
    { name: "Nimrah Cafe, Charminar", category: "cafe", nb: "Charminar", city: "Hyderabad", tier: "pro" },
    { name: "Cult.fit Kondapur", category: "gym", nb: "Kondapur", city: "Hyderabad", tier: "pro" },
    { name: "Roastery Coffee House", category: "cafe", nb: "Banjara Hills", city: "Hyderabad", tier: "premium" },
    { name: "Bawarchi Restaurant, RTC X Roads", category: "restaurant", nb: "Khairatabad", city: "Hyderabad", tier: "pro" },
    { name: "Prost Brew Pub, Gachibowli", category: "pub", nb: "Gachibowli", city: "Hyderabad", tier: "pro" },
    { name: "Cult.fit Madhapur", category: "gym", nb: "Madhapur", city: "Hyderabad", tier: "pro" },
    // made-up venues, so each ad tier has an example: a turf for box-cricket fans, a games cafe near Gachibowli
    { name: "Boundary Box Cricket Arena", category: "box-cricket", nb: "Kondapur", city: "Hyderabad", tier: "pro" },
    { name: "Dice & Chai Games Cafe", category: "cafe", nb: "Gachibowli", city: "Hyderabad", tier: "pro" },
  ].map((b) => ({ _id: new ObjectId(), name: b.name, category: b.category, bizType: CAT2BIZ[b.category] ?? "other", neighborhood: b.nb, city: b.city, ownerId: undefined as ObjectId | undefined, location: bizGeo(b.city, b.nb), walletBalanceCents: 0, verified: true, status: "approved" as const, contactName: "Manager", contactPhone: "90000 00000", photoSeed: slug(b.name), subscriptionTier: b.tier, appliedAt: ago(rand(40000)), reviewedAt: ago(rand(20000)), createdAt: ago(rand(40000)) }));

  // A few PENDING food businesses so the founder approval queue is non-empty on first open.
  const hydUsers = allUsers.filter((u) => u.city === "Hyderabad");
  const pendingOwnerIds: ObjectId[] = [];
  const pendingBusinesses = [
    { name: "Sunrise Café, Sitaphalmandi", bizType: "cafe", nb: "Sitaphalmandi", city: "Hyderabad", contactName: "Ravi Kumar", contactPhone: "98765 43210", address: "12-3-45, Main Road, Sitaphalmandi" },
    { name: "The Brew House, Madhapur", bizType: "pub", nb: "Madhapur", city: "Hyderabad", contactName: "Sneha Reddy", contactPhone: "91234 56780", address: "Road No 36, near Jubilee check post" },
    { name: "Paradise Biryani Express", bizType: "qsr", nb: "Gachibowli", city: "Hyderabad", contactName: "Imran Khan", contactPhone: "99887 76655", gstin: "36ABCDE1234F1Z5", address: "DLF Cyber City, Gachibowli" },
  ].map((b, i) => {
    const owner = hydUsers[i % Math.max(1, hydUsers.length)];
    if (owner?._id) pendingOwnerIds.push(owner._id);
    return { _id: new ObjectId(), name: b.name, category: b.bizType, bizType: b.bizType, neighborhood: b.nb, city: b.city, ownerId: owner?._id, location: bizGeo(b.city, b.nb), walletBalanceCents: 0, verified: false, status: "pending" as const, contactName: b.contactName, contactPhone: b.contactPhone, address: b.address, gstin: (b as { gstin?: string }).gstin, photoSeed: slug(b.name), subscriptionTier: "free" as const, appliedAt: ago(rand(3000)), createdAt: ago(rand(3000)) };
  });
  // Live offers (new pay-per-walk-in model): give a few businesses an owner + ad wallet.
  const OFFER_SEED = [
    { name: "Chutneys, Jubilee Hills", title: "Free filter coffee with any dosa", deal: "Order any dosa and the filter coffee is on us, all week.", rs: 30, cap: 100, claimed: 22, walkIns: 9 },
    { name: "Roastery Coffee House", title: "Flat white + cookie Rs 149", deal: "Mon to Thu, 4 to 7pm. Show your code at the counter.", rs: 15, cap: 100, claimed: 26, walkIns: 12 },
    { name: "Bawarchi Restaurant, RTC X Roads", title: "Family biryani combo", deal: "Biryani for four + drinks at a friendly fixed price.", rs: 35, cap: 80, claimed: 17, walkIns: 8 },
    { name: "Prost Brew Pub, Gachibowli", title: "Happy window 4 to 7pm", deal: "House brews at happy-hour pricing, weekdays.", rs: 25, cap: 100, claimed: 14, walkIns: 6 },
    { name: "Nimrah Cafe, Charminar", title: "Irani chai + Osmania biscuits Rs 49", deal: "Before 11am, every day. Show your code at the counter.", rs: 15, cap: 100, claimed: 31, walkIns: 15 },
  ];
  const allOffers: any[] = [];
  const offerOwnerIds: ObjectId[] = [];
  for (const o of OFFER_SEED) {
    const biz = businesses.find((b) => b.name === o.name);
    if (!biz) continue;
    const owner = pick(allUsers.filter((u) => u.city === biz.city));
    biz.ownerId = owner?._id;
    if (owner?._id) offerOwnerIds.push(owner._id);
    biz.walletBalanceCents = 200000; // Rs 2000 prepaid
    biz.verified = true;
    const now = new Date();
    allOffers.push({ _id: new ObjectId(), businessId: biz._id, title: o.title, deal: o.deal, category: biz.category, neighborhood: biz.neighborhood, city: biz.city, location: biz.location, radiusKm: 3, perRedemptionCents: o.rs * 100, validFrom: now, validTo: new Date(now.getTime() + 14 * 86400e3), redemptionCap: o.cap, claimedCount: o.claimed, redeemedCount: o.walkIns, status: "active", createdAt: ago(rand(2000)) });
  }
  await d.collection("businesses").insertMany([...businesses, ...pendingBusinesses]);
  if (allOffers.length) await d.collection("offers").insertMany(allOffers);
  // Running ads, one or more of each reach, so Home, groups, Plans, Nearby and the 3D Spotlight have something to show:
  // nearby = within radiusKm of the business; interest = people into these, in its city; everyone = its city, or all of India.
  type AdSeed = { name: string; headline: string; body: string; cta: string; reach: "nearby" | "interest" | "everyone"; radiusKm?: number; interests?: string[]; allIndia?: boolean };
  const AD_SEED: AdSeed[] = [
    { name: "Chutneys, Jubilee Hills", headline: "Sunday tiffin, done right", body: "Pesarattu, ghee idli and filter coffee from 7am.", cta: "See the menu", reach: "everyone" },
    { name: "Roastery Coffee House", headline: "Work from a garden cafe", body: "Fast wifi, single-origin pour-overs, plugs at every table.", cta: "Get directions", reach: "nearby", radiusKm: 10 },
    { name: "Prost Brew Pub, Gachibowli", headline: "Fresh brews after your run", body: "House lagers and big plates, a short walk from the lake.", cta: "Get directions", reach: "interest", interests: ["running", "cycling"] },
    { name: "Boundary Box Cricket Arena", headline: "Floodlit turf, book by the hour", body: "Bring your six. Bats, stumps and tennis balls on us.", cta: "Book a slot", reach: "interest", interests: ["box-cricket"] },
    { name: "Dice & Chai Games Cafe", headline: "200 board games and endless chai", body: "Walk in, grab a table, we'll teach you the rules.", cta: "Get directions", reach: "nearby", radiusKm: 5 },
  ];
  const adBizIds: ObjectId[] = [];
  const ads = AD_SEED.flatMap((a) => {
    const biz = businesses.find((b) => b.name === a.name);
    if (!biz) return [];
    adBizIds.push(biz._id);
    return [{
      businessId: String(biz._id), headline: a.headline, body: a.body, ctaLabel: a.cta, ctaHref: "", coverSeed: `${biz.name}-ad`,
      reach: a.reach,
      location: a.reach === "nearby" ? biz.location : undefined,
      radiusKm: a.reach === "nearby" ? a.radiusKm : undefined,
      interests: a.reach === "interest" ? a.interests : [],
      city: a.reach === "everyone" && a.allIndia ? "" : biz.city,
      placements: ["feed"], pricing: "cpc", rateCents: 500, budgetCents: 200000, spentCents: 0, impressions: 0, clicks: 0, status: "active", createdAt: new Date(),
    }];
  });
  if (ads.length) await d.collection("ads").insertMany(ads);
  // an ad only shows while its business can pay for the next click
  await d.collection("businesses").updateMany({ _id: { $in: adBizIds }, walletBalanceCents: { $lt: 100000 } }, { $set: { walletBalanceCents: 200000 } });
  // one code per person per perk
  await d.collection("redemptions").createIndex({ offerId: 1, userId: 1 }, { unique: true });
  // Grant the "business" role to every owner so the portal routes them correctly.
  const allOwnerIds = [...offerOwnerIds, ...pendingOwnerIds];
  if (allOwnerIds.length) await d.collection("users").updateMany({ _id: { $in: allOwnerIds } }, { $addToSet: { roles: "business" } });

  // Flags (control plane). LOCAL DEV: light up the long-vision layer too
  // (marketing / monetization / verticals / ai / growth / i18n) so those
  // surfaces are visible while building. Shipped defaults stay OFF in code.
  const LONGVISION = new Set(["marketing", "monetization", "verticals", "ai", "growth", "i18n"]);
  await d.collection("flags").insertMany(FLAG_DEFS.map((f) => ({ _id: new ObjectId(), key: f.key, label: f.label, description: f.description, group: f.group, klass: f.klass, defaultEnabled: LONGVISION.has(f.group) ? true : f.defaultEnabled, rules: [], updatedAt: new Date() })));

  // Indexes
  await d.collection("users").createIndex({ phone: 1 }, { unique: true });
  await d.collection("users").createIndex({ username: 1 }, { unique: true });
  await d.collection("users").createIndex({ location: "2dsphere" });
  await d.collection("users").createIndex({ city: 1 });
  await d.collection("vibeMessages").createIndex({ vibeId: 1, createdAt: 1 });
  await d.collection("datingLikes").createIndex({ fromId: 1, toId: 1 }, { unique: true });
  await d.collection("datingLikes").createIndex({ toId: 1 });
  await d.collection("venues").createIndex({ location: "2dsphere" });
  await d.collection("activities").createIndex({ location: "2dsphere" });
  await d.collection("activities").createIndex({ startAt: 1 });
  await d.collection("groups").createIndex({ slug: 1 }, { unique: true });
  await d.collection("groups").createIndex({ "members.userId": 1 });
  await d.collection("flags").createIndex({ key: 1 }, { unique: true });
  await d.collection("config").createIndex({ namespace: 1, version: -1 });
  await d.collection("friendships").createIndex({ members: 1 }); // multikey; a pair is one doc, matched by its sorted members array
  await d.collection("planMessages").createIndex({ planId: 1, createdAt: 1 });

  await fillDemoPeople(d);
  await signUpDemo(d);
  await fillAddaDemo(d);

  console.log("Seed complete (Hyderabad):");
  console.log(`   ${allUsers.length} users (login: 9000000001 / 123456 → founder, Gachibowli)`);
  console.log(`   ${allVenues.length} venues, ${allActivities.length} activities, ${allGroups.length} groups`);
  console.log(`   ${allPosts.length} posts, ${allVibes.length} vibes, ${allRecaps.length} recaps, ${businesses.length + pendingBusinesses.length} businesses (${pendingBusinesses.length} pending), ${FLAG_DEFS.length} flags`);
  process.exit(0);
}

main().catch((e) => { console.error(e); process.exit(1); });
