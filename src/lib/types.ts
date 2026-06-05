import type { ObjectId } from "mongodb";

/**
 * Full long-vision schema as TypeScript types. Every collection exists from
 * day one (Day-1 Shipping Principle); long-vision collections are seeded empty
 * and gated by feature flags rather than added in a later migration.
 *
 * `_id` is an ObjectId at the DB layer. API responses serialize it to `id`
 * (string) and dates to ISO strings via `serialize()` in ./serialize.
 */

export type Id = ObjectId;

export interface GeoPoint {
  type: "Point";
  coordinates: [number, number]; // [lng, lat]
}

// ---------------------------------------------------------------------------
// People
// ---------------------------------------------------------------------------

export type VerificationLevel = "none" | "phone" | "photo" | "id";

export interface UserSkill {
  category: string; // category id
  level: string; // skill level id from config (e.g. "casual")
}

export interface User {
  _id?: Id;
  phone: string;
  name: string;
  username: string;
  bio?: string;
  gender?: "female" | "male" | "nonbinary" | "unspecified";
  avatarSeed: string; // deterministic avatar colour seed
  neighborhood?: string; // e.g. "HSR Layout"
  city?: string; // e.g. "Bengaluru"
  location?: GeoPoint;
  interests: string[]; // category ids
  skills: UserSkill[];
  availability?: string[]; // e.g. ["weekday-evening","weekend-morning"]
  verification: VerificationLevel;
  // reputation
  attended: number;
  organized: number;
  noShows: number;
  hostRating: number; // 0-5
  ratingCount: number;
  badges: string[];
  streak: number; // consecutive weeks active
  cohorts: string[]; // arbitrary cohort tags for flag targeting
  roles: string[]; // ["founder","city_captain","neighborhood_lead"]
  following?: Id[]; // user ids this user follows (lightweight social graph)
  createdAt: Date;
  profileComplete: number; // 0-100
}

// ---------------------------------------------------------------------------
// Venues & geography
// ---------------------------------------------------------------------------

export interface Venue {
  _id?: Id;
  name: string;
  type: string; // "turf" | "court" | "cafe" | "gym" | "park" | "studio" ...
  address: string;
  neighborhood: string;
  city: string;
  location: GeoPoint;
  photoSeed: string;
  amenities?: string[];
  businessId?: Id; // claimed by a business (long-vision)
}

// ---------------------------------------------------------------------------
// Activities ("Spots"), the wedge
// ---------------------------------------------------------------------------

export type RsvpStatus = "in" | "waitlist" | "out";

export interface Rsvp {
  userId: Id;
  status: RsvpStatus;
  at: Date;
  plusOnes?: number;
  showed?: boolean; // host-marked attendance (no-show accountability)
}

export type Recurrence = "none" | "weekly" | "biweekly" | "monthly";

export interface Activity {
  _id?: Id;
  title: string;
  description?: string;
  category: string; // category id
  organizerId: Id;
  venueId?: Id;
  venueName?: string;
  neighborhood: string;
  city: string;
  location?: GeoPoint;
  startAt: Date;
  durationMins: number;
  capacity: number;
  skillLevel?: string;
  womenOnly: boolean;
  access: "public" | "private" | "invite";
  recurrence: Recurrence;
  groupId?: Id; // recurring series anchor group
  rsvps: Rsvp[];
  coverSeed: string;
  status: "active" | "cancelled" | "completed";
  // monetization (flagged): paid entry via real money only, never coins
  priceCents?: number;
  sponsoredBy?: Id; // business id (flagged)
  createdAt: Date;
}

// ---------------------------------------------------------------------------
// Groups / communities
// ---------------------------------------------------------------------------

export interface GroupMember {
  userId: Id;
  role: "admin" | "member";
  joinedAt: Date;
  attendance: number;
}

export interface Group {
  _id?: Id;
  name: string;
  slug: string;
  description?: string;
  category: string;
  neighborhood: string;
  city: string;
  coverSeed: string;
  access: "open" | "request" | "invite";
  womenOnly: boolean;
  members: GroupMember[];
  recurringDays?: string[]; // ["sun","tue"]
  recurringTime?: string; // "08:00"
  createdAt: Date;
}

// ---------------------------------------------------------------------------
// Social surfaces
// ---------------------------------------------------------------------------

export interface PollOption {
  text: string;
  votes: Id[];
}

export interface Post {
  _id?: Id;
  authorId: Id;
  kind: "text" | "photo" | "poll" | "checkin";
  text?: string;
  photoSeed?: string;
  poll?: PollOption[];
  checkinVenueId?: Id;
  checkinVenueName?: string;
  neighborhood: string;
  city: string;
  likes: Id[];
  commentCount: number;
  scope: "nearby" | "following";
  sponsoredBy?: Id; // flagged
  createdAt: Date;
}

export interface Comment {
  _id?: Id;
  postId: Id;
  authorId: Id;
  text: string;
  createdAt: Date;
}

/** Vibe = live local/interest chat room. NO virtual currency, ever. */
export interface Vibe {
  _id?: Id;
  title: string;
  topic?: string;
  hostId: Id;
  neighborhood: string;
  city: string;
  access: "public" | "private";
  participants: Id[];
  emoji?: string;
  active: boolean;
  createdAt: Date;
}

export interface VibeMessage {
  _id?: Id;
  vibeId: Id;
  authorId: Id;
  text: string;
  createdAt: Date;
}

/** Recap = photo moment bound to a real activity. */
export interface Recap {
  _id?: Id;
  authorId: Id;
  activityId?: Id;
  groupId?: Id;
  caption?: string;
  photoSeed: string;
  neighborhood: string;
  city: string;
  likes: Id[];
  createdAt: Date;
}

// ---------------------------------------------------------------------------
// Chats & messaging
// ---------------------------------------------------------------------------

export type ChatKind = "activity" | "group" | "dm";

export interface Chat {
  _id?: Id;
  kind: ChatKind;
  refId?: Id; // activity or group id
  memberIds: Id[];
  title?: string;
  lastMessageAt?: Date;
  createdAt: Date;
}

export interface Message {
  _id?: Id;
  chatId: Id;
  authorId: Id;
  text: string;
  createdAt: Date;
}

// ---------------------------------------------------------------------------
// Safety
// ---------------------------------------------------------------------------

export interface Report {
  _id?: Id;
  reporterId: Id;
  targetType: "user" | "activity" | "post" | "vibe" | "message";
  targetId: Id;
  reason: string;
  note?: string;
  status: "open" | "actioned" | "dismissed";
  createdAt: Date;
}

export interface Block {
  _id?: Id;
  userId: Id;
  blockedId: Id;
  createdAt: Date;
}

// ---------------------------------------------------------------------------
// Flags & config (the control plane)
// ---------------------------------------------------------------------------

export type FlagClass = "A" | "B" | "C" | "D";

export interface FlagRule {
  scope: "global" | "city" | "neighborhood" | "cohort" | "user";
  value?: string; // city name, cohort tag, user id...
  enabled: boolean;
  percentage?: number; // 0-100 rollout
}

export interface Flag {
  _id?: Id;
  key: string;
  label: string;
  description: string;
  group: string; // "wedge" | "social" | "marketing" | "safety" ...
  klass: FlagClass;
  defaultEnabled: boolean;
  rules: FlagRule[];
  updatedAt: Date;
}

export interface ConfigDoc {
  _id?: Id;
  namespace: string; // "categories" | "skillLevels" | "filters" | "nav" | "copy" ...
  data: unknown; // arbitrary JSON, validated by Zod per namespace
  version: number;
  scope?: { type: "global" | "city" | "neighborhood"; value?: string };
  updatedAt: Date;
}

export interface AuditEntry {
  _id?: Id;
  actorId?: Id;
  actor: string;
  action: string; // "flag.update" | "config.update"
  target: string;
  before?: unknown;
  after?: unknown;
  createdAt: Date;
}

// ---------------------------------------------------------------------------
// Long-vision "marketing" layer (built, flag-gated OFF)
// ---------------------------------------------------------------------------

export interface Business {
  _id?: Id;
  name: string;
  category: string;
  neighborhood: string;
  city: string;
  ownerId?: Id;
  verified: boolean;
  photoSeed: string;
  subscriptionTier?: "free" | "pro" | "premium"; // deprecated (old subscription model)
  walletBalanceCents?: number; // prepaid ad wallet (pay-per-redemption)
  location?: GeoPoint;
  createdAt: Date;
}

// A time-boxed offer a business promotes to nearby, interest-matched users.
// Billing happens per verified redemption (pay-per-walk-in), not per listing.
export interface Offer {
  _id?: Id;
  businessId: Id;
  title: string;            // e.g. "First gym session free"
  deal: string;             // human description / fine print
  category: string;
  neighborhood: string;
  city: string;
  location?: GeoPoint;
  radiusKm: number;         // default 3
  perRedemptionCents: number;
  validFrom: Date;
  validTo: Date;
  redemptionCap: number;
  claimedCount: number;
  redeemedCount: number;
  status: "active" | "paused" | "ended";
  createdAt: Date;
}

// A customer claim of an offer; the staff-confirmed redeem is the single billing event.
export interface Redemption {
  _id?: Id;
  offerId: Id;
  businessId: Id;
  userId: Id;
  code: string;             // one-time code the customer shows; staff taps to confirm
  status: "claimed" | "redeemed";
  claimedAt: Date;
  redeemedAt?: Date;
}

export interface Sponsorship {
  _id?: Id;
  businessId: Id;
  targetType: "activity" | "post" | "group" | "vibe";
  targetId?: Id;
  budgetCents: number;
  active: boolean;
  createdAt: Date;
}

export interface Notification {
  _id?: Id;
  userId: Id;
  kind: string;
  text: string;
  href?: string;
  read: boolean;
  createdAt: Date;
}
