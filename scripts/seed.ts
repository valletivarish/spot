/**
 * Seed the living HSR Layout world so every screen feels alive on first open
 * (the anti-empty-feed strategy, §4.2). Run with: pnpm seed
 *
 * Uses the native MongoDB driver directly (no @/ alias) so it runs under tsx.
 */
import { ObjectId } from "mongodb";
import { getDb } from "../src/lib/db";
import { FLAG_DEFS } from "../src/lib/flags";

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
  for (let i = a.length - 1; i > 0; i--) {
    const j = rand(i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a.slice(0, Math.min(k, a.length));
};
const slug = (s: string) =>
  s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

// ---- geography ----
const NB: Record<string, [number, number]> = {
  "HSR Layout": [77.6446, 12.9116],
  Koramangala: [77.6309, 12.9352],
  Indiranagar: [77.6408, 12.9719],
  Bellandur: [77.6762, 12.9259],
};
const CITY = "Bengaluru";
const jitter = (c: [number, number], r = 0.012): [number, number] => [
  c[0] + (Math.random() - 0.5) * r,
  c[1] + (Math.random() - 0.5) * r,
];
const geo = (nb: string) => ({ type: "Point" as const, coordinates: jitter(NB[nb] ?? NB["HSR Layout"]) });

// ---- people ----
const PEOPLE: { name: string; g: "male" | "female" }[] = [
  { name: "Rahul Kumar", g: "male" }, { name: "Priya Sharma", g: "female" },
  { name: "Arjun Reddy", g: "male" }, { name: "Sneha Nair", g: "female" },
  { name: "Vikram Singh", g: "male" }, { name: "Ananya Iyer", g: "female" },
  { name: "Karthik Rao", g: "male" }, { name: "Divya Menon", g: "female" },
  { name: "Rohit Verma", g: "male" }, { name: "Meera Krishnan", g: "female" },
  { name: "Aditya Joshi", g: "male" }, { name: "Pooja Hegde", g: "female" },
  { name: "Sanjay Gowda", g: "male" }, { name: "Nisha Pillai", g: "female" },
  { name: "Varun Shetty", g: "male" }, { name: "Kavya Desai", g: "female" },
  { name: "Akash Patel", g: "male" }, { name: "Riya Kapoor", g: "female" },
  { name: "Manish Gupta", g: "male" }, { name: "Shreya Bose", g: "female" },
  { name: "Nikhil Jain", g: "male" }, { name: "Tanvi Shah", g: "female" },
  { name: "Suresh Babu", g: "male" }, { name: "Lakshmi Raghavan", g: "female" },
  { name: "Gaurav Malhotra", g: "male" }, { name: "Ishita Roy", g: "female" },
  { name: "Harsha Vardhan", g: "male" }, { name: "Aishwarya Rao", g: "female" },
  { name: "Deepak Nayak", g: "male" }, { name: "Sakshi Agarwal", g: "female" },
  { name: "Vivek Anand", g: "male" }, { name: "Neha Saxena", g: "female" },
  { name: "Rakesh Pillai", g: "male" }, { name: "Aparna Kamath", g: "female" },
  { name: "Yash Thakur", g: "male" }, { name: "Sruthi Menon", g: "female" },
];

const ALL_CATS = [
  "box-cricket", "football", "badminton", "pickleball", "tennis", "basketball",
  "running", "cycling", "gym", "yoga", "gaming", "board-games", "esports",
  "study", "book-club", "cafe", "networking", "music-jam", "hiking", "photography-walk", "weekend-plan",
];
const SKILL_BY_SET: Record<string, string[]> = {
  sport: ["casual", "intermediate", "competitive"],
  study: ["beginner", "intermediate", "advanced"],
  generic: ["all-levels"],
};
const SPORT_CATS = new Set(["box-cricket", "football", "badminton", "pickleball", "tennis", "basketball", "running", "cycling", "gym", "swimming", "esports", "hiking"]);
const skillFor = (cat: string) =>
  SPORT_CATS.has(cat) ? pick(SKILL_BY_SET.sport) : cat === "study" ? pick(SKILL_BY_SET.study) : "all-levels";

async function main() {
  const d = await getDb();
  console.log("Connected. Clearing collections…");
  const names = ["users", "venues", "activities", "groups", "posts", "comments", "vibes", "vibeMessages", "recaps", "chats", "messages", "reports", "blocks", "flags", "config", "audit", "businesses", "sponsorships", "notifications"];
  for (const n of names) await d.collection(n).deleteMany({});

  // ---- Users ----
  const users = PEOPLE.map((p, i) => {
    const nb = pick(["HSR Layout", "HSR Layout", "Koramangala", "Indiranagar", "Bellandur"]);
    const interests = sample(ALL_CATS, 2 + rand(3));
    return {
      _id: new ObjectId(),
      phone: `90000${String(100 + i).padStart(5, "0")}`.slice(0, 12),
      name: p.name,
      username: slug(p.name) + (rand(90) + 10),
      bio: pick(["New to Bangalore, looking for my people.", "Weekend sports + weekday chai.", "Here to play, not to scroll.", "Box cricket every Sunday. Always.", "Runner. Reader. Ramen.", ""]),
      gender: p.g,
      avatarSeed: slug(p.name),
      neighborhood: nb,
      city: CITY,
      location: geo(nb),
      interests,
      skills: interests.map((c) => ({ category: c, level: skillFor(c) })),
      availability: sample(["weekday-morning", "weekday-evening", "weekend-morning", "weekend-evening"], 2),
      verification: pick(["phone", "phone", "phone", "photo", "id"]),
      attended: rand(40),
      organized: rand(8),
      noShows: rand(3),
      hostRating: 4 + Math.random(),
      ratingCount: rand(30),
      badges: sample(["founding-member", "regular", "captain", "early-bird"], rand(3)),
      streak: rand(12),
      cohorts: [],
      roles: [] as string[],
      createdAt: ago(rand(60) * 1440),
      profileComplete: 60 + rand(41),
    };
  });

  // Founder / demo user — log in with phone 9000000001, OTP 123456
  const founder = {
    _id: new ObjectId(),
    phone: "9000000001",
    name: "Tarun",
    username: "tarun",
    bio: "Founder of Spot. Building the place where weekend plans actually happen.",
    gender: "male" as const,
    avatarSeed: "tarun",
    neighborhood: "HSR Layout",
    city: CITY,
    location: geo("HSR Layout"),
    interests: ["box-cricket", "badminton", "gaming", "cafe"],
    skills: [
      { category: "box-cricket", level: "intermediate" },
      { category: "badminton", level: "casual" },
    ],
    availability: ["weekend-morning", "weekday-evening"],
    verification: "id",
    attended: 23, organized: 11, noShows: 0, hostRating: 4.9, ratingCount: 18,
    badges: ["founding-member", "captain"], streak: 7, cohorts: ["early-access"],
    roles: ["founder"], createdAt: ago(90 * 1440), profileComplete: 100,
  };
  const allUsers = [founder, ...users];
  await d.collection("users").insertMany(allUsers as any);
  const uid = (n: number) => users[n]._id;

  // ---- Venues ----
  const venueDefs = [
    { name: "Play Arena", type: "turf", nb: "HSR Layout" },
    { name: "Padukone–Dravid Centre for Sports Excellence", type: "court", nb: "Koramangala" },
    { name: "Agara Lake", type: "park", nb: "HSR Layout" },
    { name: "Cult.fit HSR", type: "gym", nb: "HSR Layout" },
    { name: "Third Wave Coffee, HSR", type: "cafe", nb: "HSR Layout" },
    { name: "Smaaash Gaming, Koramangala", type: "gaming", nb: "Koramangala" },
    { name: "HSR BDA Sports Complex", type: "court", nb: "HSR Layout" },
    { name: "Dyu Art Cafe", type: "cafe", nb: "Koramangala" },
    { name: "Sankey Turf, HSR", type: "turf", nb: "HSR Layout" },
    { name: "Indiranagar 100ft Road", type: "park", nb: "Indiranagar" },
  ];
  const venues = venueDefs.map((v) => ({
    _id: new ObjectId(),
    name: v.name, type: v.type, address: `${v.name}, ${v.nb}, ${CITY}`,
    neighborhood: v.nb, city: CITY, location: geo(v.nb), photoSeed: slug(v.name), amenities: [],
  }));
  await d.collection("venues").insertMany(venues as any);
  const venueByType = (t: string) => venues.filter((v) => v.type === t);
  const venueFor = (cat: string) => {
    if (["box-cricket", "football"].includes(cat)) return pick(venueByType("turf"));
    if (["badminton", "tennis", "pickleball", "basketball"].includes(cat)) return pick(venueByType("court"));
    if (cat === "gym") return pick(venueByType("gym"));
    if (["gaming", "esports"].includes(cat)) return pick(venueByType("gaming"));
    if (["cafe", "book-club", "networking", "study"].includes(cat)) return pick(venueByType("cafe"));
    if (["running", "cycling", "hiking", "photography-walk"].includes(cat)) return pick(venueByType("park"));
    return pick(venues);
  };

  const CAT_DEFAULTS: Record<string, { cap: number; dur: number }> = {
    "box-cricket": { cap: 12, dur: 90 }, football: { cap: 10, dur: 90 }, badminton: { cap: 4, dur: 60 },
    pickleball: { cap: 4, dur: 60 }, tennis: { cap: 4, dur: 60 }, basketball: { cap: 10, dur: 90 },
    running: { cap: 20, dur: 60 }, cycling: { cap: 15, dur: 120 }, gym: { cap: 4, dur: 60 },
    yoga: { cap: 12, dur: 60 }, gaming: { cap: 6, dur: 120 }, "board-games": { cap: 6, dur: 120 },
    esports: { cap: 10, dur: 180 }, study: { cap: 5, dur: 120 }, "book-club": { cap: 8, dur: 90 },
    cafe: { cap: 6, dur: 90 }, networking: { cap: 20, dur: 120 }, "music-jam": { cap: 6, dur: 120 },
    hiking: { cap: 15, dur: 300 }, "photography-walk": { cap: 10, dur: 120 }, "weekend-plan": { cap: 8, dur: 180 },
  };

  // ---- Activities ----
  type ASpec = { title: string; cat: string; day: number; hour: number; women?: boolean; rec?: string; cap?: number };
  const specs: ASpec[] = [
    { title: "Sunday Box Cricket", cat: "box-cricket", day: nextDow(0), hour: 8, rec: "weekly" },
    { title: "Saturday 7s Football", cat: "football", day: nextDow(6), hour: 17 },
    { title: "Evening Badminton Doubles", cat: "badminton", day: 1, hour: 19, rec: "weekly" },
    { title: "Women's Badminton Social", cat: "badminton", day: 2, hour: 18, women: true },
    { title: "Sunrise Run @ Agara Lake", cat: "running", day: nextDow(0), hour: 6, rec: "weekly" },
    { title: "Midweek Tempo Run", cat: "running", day: 3, hour: 6 },
    { title: "Weekend Long Ride to Nandi foothills", cat: "cycling", day: nextDow(6), hour: 6 },
    { title: "Leg Day Buddies", cat: "gym", day: 1, hour: 7 },
    { title: "Pickleball Open Play", cat: "pickleball", day: 2, hour: 20 },
    { title: "Valorant LAN Night", cat: "esports", day: nextDow(5), hour: 19 },
    { title: "Catan & Wingspan Night", cat: "board-games", day: nextDow(6), hour: 18, rec: "weekly" },
    { title: "GATE Prep Study Circle", cat: "study", day: 1, hour: 10, rec: "weekly" },
    { title: "Sunday Book Club: Fiction", cat: "book-club", day: nextDow(0), hour: 11 },
    { title: "Coffee & Co-working", cat: "cafe", day: 0, hour: 9 },
    { title: "HSR Founders & Builders Meetup", cat: "networking", day: nextDow(4), hour: 18 },
    { title: "Acoustic Jam Session", cat: "music-jam", day: nextDow(6), hour: 17 },
    { title: "Nandi Hills Sunrise Trek", cat: "hiking", day: nextDow(0), hour: 4 },
    { title: "Cubbon Park Photo Walk", cat: "photography-walk", day: nextDow(6), hour: 7 },
    { title: "Morning Yoga in the Park", cat: "yoga", day: 1, hour: 6 },
    { title: "3v3 Basketball Run", cat: "basketball", day: 4, hour: 19 },
    { title: "Tennis Hitting Partners", cat: "tennis", day: 2, hour: 7 },
    { title: "Tuesday Box Cricket", cat: "box-cricket", day: 2, hour: 20 },
    { title: "Cafe Hopping Crew", cat: "cafe", day: nextDow(6), hour: 16 },
    { title: "Weekend Brunch Plan", cat: "weekend-plan", day: nextDow(0), hour: 12 },
    { title: "Late Night Football", cat: "football", day: 3, hour: 21 },
    { title: "Beginners' Running Group", cat: "running", day: 5, hour: 18, women: true },
  ];

  const activities = specs.map((s) => {
    const def = CAT_DEFAULTS[s.cat] ?? { cap: 8, dur: 90 };
    const cap = s.cap ?? def.cap;
    const venue = venueFor(s.cat);
    const organizer = pick(allUsers);
    const goingCount = Math.min(cap, Math.max(2, Math.round(cap * (0.45 + Math.random() * 0.6))));
    const attendees = sample(allUsers, goingCount);
    const rsvps = attendees.map((u) => ({ userId: u._id, status: "in", at: ago(rand(2000)) }));
    return {
      _id: new ObjectId(),
      title: s.title,
      description: pick([
        "All welcome — we keep it friendly and on time.",
        "Regular crew + new faces. Come say hi!",
        "We split teams fairly. Just bring your energy.",
        "Beginners encouraged. We'll show you the ropes.",
      ]),
      category: s.cat,
      organizerId: organizer._id,
      venueId: venue._id,
      venueName: venue.name,
      neighborhood: venue.neighborhood,
      city: CITY,
      location: venue.location,
      startAt: at(s.day, s.hour),
      durationMins: def.dur,
      capacity: cap,
      skillLevel: skillFor(s.cat),
      womenOnly: !!s.women,
      access: "public",
      recurrence: s.rec ?? "none",
      rsvps,
      coverSeed: slug(s.title),
      status: "active",
      createdAt: ago(rand(5000)),
    };
  });
  await d.collection("activities").insertMany(activities as any);

  // ---- Groups ----
  const groupDefs = [
    { name: "HSR Sunday Box Cricket Crew", cat: "box-cricket", nb: "HSR Layout", days: ["sun"], time: "08:00" },
    { name: "Koramangala Badminton Club", cat: "badminton", nb: "Koramangala", days: ["tue", "thu"], time: "19:00" },
    { name: "HSR Sunrise Runners", cat: "running", nb: "HSR Layout", days: ["sun", "wed"], time: "06:00" },
    { name: "Indiranagar Cycling Collective", cat: "cycling", nb: "Indiranagar", days: ["sat"], time: "06:00" },
    { name: "HSR Board Game Nights", cat: "board-games", nb: "HSR Layout", days: ["sat"], time: "18:00" },
    { name: "Bangalore Weekend Trekkers", cat: "hiking", nb: "HSR Layout", days: ["sun"], time: "05:00" },
  ];
  const groups = groupDefs.map((g) => {
    const memberUsers = sample(allUsers, 8 + rand(30));
    const members = memberUsers.map((u, i) => ({
      userId: u._id, role: i === 0 ? "admin" : "member", joinedAt: ago(rand(40000)), attendance: rand(20),
    }));
    return {
      _id: new ObjectId(),
      name: g.name, slug: slug(g.name), category: g.cat, neighborhood: g.nb, city: CITY,
      description: `${g.name} — we meet ${g.days.join(" & ")} at ${g.time}. Show up, be a regular.`,
      coverSeed: slug(g.name), access: "open", womenOnly: false, members,
      recurringDays: g.days, recurringTime: g.time, createdAt: ago(rand(60000)),
    };
  });
  await d.collection("groups").insertMany(groups as any);

  // Link recurring activities to matching groups
  for (const a of activities) {
    if (a.recurrence !== "none") {
      const g = groups.find((gr) => gr.category === a.category && gr.neighborhood === a.neighborhood);
      if (g) await d.collection("activities").updateOne({ _id: a._id }, { $set: { groupId: g._id } });
    }
  }

  // ---- Posts ----
  const postSpecs = [
    { kind: "text", text: "Just moved to HSR for a new job. Anyone up for badminton this week? 🏸" },
    { kind: "poll", text: "Best time for Sunday box cricket?", poll: ["7 AM", "8 AM", "9 AM"] },
    { kind: "checkin", text: "Sunday scenes ☕", venue: 4 },
    { kind: "text", text: "Knee acting up after Saturday football — good physio near HSR? 🙏" },
    { kind: "photo", text: "Yesterday's sunrise run gang 🌅", venue: 2 },
    { kind: "text", text: "Starting a small GATE study circle in HSR. DM if you're prepping! 📚" },
    { kind: "poll", text: "Pickleball or tennis this weekend?", poll: ["Pickleball", "Tennis", "Both!"] },
    { kind: "checkin", text: "Board game night was a blast 🎲", venue: 7 },
    { kind: "text", text: "New to Bangalore and don't know anyone yet. Where do people hang out in HSR on weekends?" },
    { kind: "photo", text: "Cafe hopping crew assemble ☕✨", venue: 4 },
  ];
  const posts = postSpecs.map((p) => {
    const author = pick(allUsers);
    const likers = sample(allUsers, rand(30));
    return {
      _id: new ObjectId(),
      authorId: author._id,
      kind: p.kind,
      text: p.text,
      photoSeed: p.kind === "photo" ? slug(p.text) : undefined,
      poll: p.poll ? p.poll.map((t) => ({ text: t, votes: sample(allUsers, rand(15)).map((u) => u._id) })) : undefined,
      checkinVenueId: p.venue !== undefined ? venues[p.venue]._id : undefined,
      checkinVenueName: p.venue !== undefined ? venues[p.venue].name : undefined,
      neighborhood: author.neighborhood,
      city: CITY,
      likes: likers.map((u) => u._id),
      commentCount: rand(8),
      scope: "nearby",
      createdAt: ago(rand(4320)),
    };
  });
  await d.collection("posts").insertMany(posts as any);

  // ---- Vibes (live rooms — NO coins) ----
  const vibeDefs = [
    { title: "HSR newcomers 👋", topic: "Just moved here", emoji: "👋" },
    { title: "Tonight's cricket plans 🏏", topic: "box-cricket", emoji: "🏏" },
    { title: "Bangalore cafe hunt ☕", topic: "cafe", emoji: "☕" },
    { title: "Valorant squad up 🎮", topic: "gaming", emoji: "🎮" },
    { title: "Weekend trek ideas 🥾", topic: "hiking", emoji: "🥾" },
    { title: "Late night chai & talks 🍵", topic: "hangout", emoji: "🍵" },
  ];
  const vibes = vibeDefs.map((v) => {
    const host = pick(allUsers);
    const participants = sample(allUsers, 4 + rand(40));
    return {
      _id: new ObjectId(),
      title: v.title, topic: v.topic, hostId: host._id,
      neighborhood: host.neighborhood, city: CITY, access: "public",
      participants: participants.map((u) => u._id), emoji: v.emoji, active: true,
      createdAt: ago(rand(180)),
    };
  });
  await d.collection("vibes").insertMany(vibes as any);

  // ---- Recaps (tied to activities) ----
  const recaps = sample(activities, 6).map((a) => {
    const author = pick(allUsers);
    return {
      _id: new ObjectId(),
      authorId: author._id, activityId: a._id, groupId: (a as { groupId?: ObjectId }).groupId,
      caption: pick(["What a session 🔥", "Same time next week?", "New crew, instant friends.", "Sweaty but worth it 💪"]),
      photoSeed: slug(a.title) + "-recap", neighborhood: a.neighborhood, city: CITY,
      likes: sample(allUsers, rand(25)).map((u) => u._id), createdAt: ago(rand(3000)),
    };
  });
  await d.collection("recaps").insertMany(recaps as any);

  // ---- Businesses (long-vision "marketing" layer — exists, surfaced only when flagged) ----
  const bizDefs = [
    { name: "Cult.fit HSR", category: "gym", nb: "HSR Layout", tier: "pro" },
    { name: "Third Wave Coffee, HSR", category: "cafe", nb: "HSR Layout", tier: "premium" },
    { name: "Play Arena", category: "box-cricket", nb: "HSR Layout", tier: "pro" },
    { name: "Smaaash Gaming, Koramangala", category: "gaming", nb: "Koramangala", tier: "free" },
    { name: "Padukone–Dravid Centre", category: "badminton", nb: "Koramangala", tier: "pro" },
    { name: "Roast Coffee House", category: "cafe", nb: "Indiranagar", tier: "free" },
    { name: "Iron Paradise Gym", category: "gym", nb: "HSR Layout", tier: "free" },
    { name: "Turf XI Bellandur", category: "football", nb: "Bellandur", tier: "pro" },
  ];
  const businesses = bizDefs.map((b) => ({
    _id: new ObjectId(),
    name: b.name, category: b.category, neighborhood: b.nb, city: CITY,
    ownerId: undefined, verified: b.tier !== "free", photoSeed: slug(b.name),
    subscriptionTier: b.tier, createdAt: ago(rand(40000)),
  }));
  await d.collection("businesses").insertMany(businesses as any);

  // ---- Flags (control plane) ----
  const flagDocs = FLAG_DEFS.map((f) => ({
    _id: new ObjectId(),
    key: f.key, label: f.label, description: f.description, group: f.group,
    klass: f.klass, defaultEnabled: f.defaultEnabled, rules: [], updatedAt: new Date(),
  }));
  await d.collection("flags").insertMany(flagDocs as any);

  // ---- Indexes ----
  await d.collection("users").createIndex({ phone: 1 }, { unique: true });
  await d.collection("users").createIndex({ username: 1 }, { unique: true });
  await d.collection("users").createIndex({ location: "2dsphere" });
  await d.collection("venues").createIndex({ location: "2dsphere" });
  await d.collection("activities").createIndex({ location: "2dsphere" });
  await d.collection("activities").createIndex({ startAt: 1 });
  await d.collection("activities").createIndex({ category: 1, neighborhood: 1 });
  await d.collection("groups").createIndex({ slug: 1 }, { unique: true });
  await d.collection("flags").createIndex({ key: 1 }, { unique: true });
  await d.collection("config").createIndex({ namespace: 1, version: -1 });
  await d.collection("posts").createIndex({ createdAt: -1 });
  await d.collection("vibes").createIndex({ active: 1, createdAt: -1 });

  console.log("✅ Seed complete:");
  console.log(`   ${allUsers.length} users (login: phone 9000000001, OTP 123456 → founder)`);
  console.log(`   ${venues.length} venues, ${activities.length} activities, ${groups.length} groups`);
  console.log(`   ${posts.length} posts, ${vibes.length} vibes, ${recaps.length} recaps, ${businesses.length} businesses, ${flagDocs.length} flags`);
  process.exit(0);
}

function nextDow(target: number): number {
  // day offset (0..6) from today to the next given weekday in IST
  const todayIstDow = new Date(istMidnightToday + 12 * 3600e3).getUTCDay();
  return (target - todayIstDow + 7) % 7 || 7;
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
