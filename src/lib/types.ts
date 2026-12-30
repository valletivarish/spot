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
  photoId?: string; // their Friends photo, in the photos collection
  datingPhotoIds?: string[]; // Dating photos, first one is the card
  neighborhood?: string; // e.g. "Gachibowli"
  city?: string; // e.g. "Hyderabad"
  location?: GeoPoint;
  state?: string; // from their location
  locatedAt?: Date; // when their location was last checked
  locationHoldUntil?: Date; // too many fake locations: Friends and Dating are shut until then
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
  // which interface the user is in. Chosen at login; shares the same account + graph.
  mode?: "meet" | "dating";
  // dating mode (intent-based, layered on the same people graph)
  datingBio?: string;
  seeking?: "women" | "men" | "everyone";
  datingAge?: [number, number]; // age range to show, default 18-45
  datingScope?: "city" | "anywhere"; // only my city, or everyone (my city first)
  age?: number; // typed by people who joined before dates of birth; use ageOf()
  dob?: string; // YYYY-MM-DD, set once
  privacy?: "public" | "private"; // private approves followers, and keeps posts to friends and followers
  workKind?: string;
  cinema?: string; // whose films they grew up with (lib/films)
  films?: string[]; // up to five they'd watch again
  feed?: { from?: string; fields?: string[] }; // what they want Home to show
  fields?: string[];
  datingToday?: import("./datingRank").Today; // the five people picked for today
  passedIds?: Id[]; // people passed in dating discover (kept out of the stack)
  blockedIds?: Id[]; // people this user blocked (hidden everywhere, both directions)
  createdAt: Date;
  profileComplete: number; // 0-100
  cityTenure?: "new" | "year" | "local"; // asked at sign-up: how long they have lived in the city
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
  approx?: boolean; // the point is only the area, so check-in can't measure from it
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

// A "wave" is a low-stakes intro request. No cold DMs: a wave must be accepted
// before a 1:1 chat opens. One pending wave per direction per pair.
export interface Wave {
  _id?: Id;
  fromId: Id;
  toId: Id;
  message?: string;
  status: "pending" | "accepted" | "ignored";
  chatId?: Id; // the DM chat created on accept
  createdAt: Date;
  respondedAt?: Date;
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

// Business lifecycle. A business is invisible to diners and cannot spend money or
// go live until a founder approves it (role-gated "Spot for Business" portal).
export type BusinessStatus = "pending" | "approved" | "rejected" | "suspended";

export interface Business {
  _id?: Id;
  name: string;
  category: string; // legacy activity-category field (kept for back-compat)
  bizType?: string; // BUSINESS_CATEGORIES id (food-first taxonomy) — the real classifier
  neighborhood: string;
  city: string;
  ownerId?: Id;
  verified: boolean;
  photoSeed: string;
  subscriptionTier?: "free" | "pro" | "premium"; // deprecated (old subscription model)
  walletBalanceCents?: number; // prepaid ad wallet (pay-per-redemption)
  location?: GeoPoint;
  // --- registration / approval gate ---
  status: BusinessStatus;
  contactName?: string;
  contactPhone?: string;
  address?: string;
  gstin?: string;
  appliedAt?: Date;
  reviewedAt?: Date;
  reviewedBy?: Id;
  rejectionReason?: string;
  // --- marketing suite (Spot Local for Business) ---
  foodType?: "cafe" | "restaurant" | "pub" | "cloudkitchen" | "bakery";
  gbpPlaceId?: string;
  metaPageId?: string;
  whatsappBspId?: string;
  marketingEnabled?: boolean;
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
  campaignId?: Id;
  mechanic?: "free_addon" | "combo" | "loyalty_stamp" | "time_window" | "percent_off";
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
  campaignId?: Id;
  contactId?: Id;
  sourceChannel?: "whatsapp" | "gbp" | "instagram" | "influencer" | "spot" | "counter";
  influencerDealId?: Id;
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
  actorId?: Id; // who did the thing; their face shows in the Inbox
  read: boolean;
  createdAt: Date;
}


// ===========================================================================
// Spot Local for Business — marketing cockpit (gated by biz.profiles)
// ===========================================================================

export interface CustomerContact {
  _id?: Id;
  businessId: Id;
  phone: string;
  name?: string;
  optInSource: "table_qr" | "bill_qr" | "checkout" | "offer_claim" | "manual";
  optInStatus: "opted_in" | "opted_out" | "pending";
  consentAt?: Date;
  tags: string[]; // regular | lapsed | new | ...
  lastVisit?: Date;
  visitCount: number;
  spendCentsTotal: number;
  createdAt: Date;
}

export interface OptInLedger {
  _id?: Id;
  businessId: Id;
  contactId: Id;
  event: "opt_in" | "opt_out";
  source: string;
  at: Date;
}

export interface Segment {
  _id?: Id;
  businessId: Id;
  name: string;
  rule: "lapsed_30d" | "regulars" | "new_7d" | "all_opted_in" | "custom";
  lastCount: number;
  updatedAt: Date;
}

export type CampaignType =
  | "launch" | "festival" | "weekend_brunch" | "ipl" | "winback"
  | "review_drive" | "menu_spotlight" | "whatsapp_broadcast" | "gbp_post" | "influencer"
  | "first_visit" | "membership" | "off_peak";

export interface Campaign {
  _id?: Id;
  businessId: Id;
  type: CampaignType;
  templateKey?: string;
  title: string;
  offerId?: Id;
  channels: ("whatsapp" | "instagram" | "facebook" | "gbp" | "spot_feed")[];
  audienceRule?: string;
  status: "draft" | "scheduled" | "live" | "paused" | "ended";
  scheduleAt?: Date;
  createdAt: Date;
}

export interface CampaignTemplate {
  _id?: Id;
  key: string;
  label: string;
  type: CampaignType;
  blurb: string;
  defaultMechanic: Offer["mechanic"];
  captionEn: string;
  captionHi: string;
  defaultChannels: Campaign["channels"];
  leadDays: number;
}

export interface MessageTemplate {
  _id?: Id;
  businessId?: Id; // undefined = global
  channel: "whatsapp";
  key: "todays_special" | "festival" | "winback" | "review_request";
  locale: "en" | "hi";
  body: string;
  approved: boolean;
}

export interface Broadcast {
  _id?: Id;
  businessId: Id;
  campaignId?: Id;
  segmentId?: Id;
  templateKey: string;
  sendWindow: string;
  scheduledAt?: Date;
  audienceSize: number;
  sentCount: number;
  readCount: number;
  redeemedCount: number;
  status: "draft" | "scheduled" | "sending" | "sent" | "failed";
  createdAt: Date;
}

export interface BroadcastJob {
  _id?: Id;
  broadcastId: Id;
  businessId: Id;
  contactId: Id;
  code: string;
  status: "queued" | "sent" | "delivered" | "read" | "failed" | "skipped_optout";
  sentAt?: Date;
  attempts: number;
}

export interface ReviewRequest {
  _id?: Id;
  businessId: Id;
  contactId?: Id;
  redemptionId?: Id;
  channel: "whatsapp" | "qr";
  sentAt: Date;
  clicked: boolean;
  ratingIntent?: "high" | "low";
  reviewLanded: boolean;
  status: "sent" | "clicked" | "landed" | "low_intercepted";
}

export interface Review {
  _id?: Id;
  businessId: Id;
  source: "gbp" | "spot";
  rating: number;
  text?: string;
  authorName?: string;
  reply?: string;
  replyStatus: "none" | "drafted" | "posted";
  createdAt: Date;
}

export interface GbpLocation {
  _id?: Id;
  businessId: Id;
  gbpPlaceId?: string;
  connected: boolean;
  lastSyncAt?: Date;
  viewsWeekly: number;
  directionRequestsWeekly: number;
  callsWeekly: number;
  starAvg: number;
  photoCountThisMonth: number;
}

export interface GbpPost {
  _id?: Id;
  businessId: Id;
  campaignId?: Id;
  offerId?: Id;
  body: string;
  publishAt?: Date;
  status: "draft" | "scheduled" | "published" | "failed";
  createdAt: Date;
}

export interface MenuItem {
  _id?: Id;
  businessId: Id;
  name: string;
  priceCents: number;
  photoSeed: string;
  isSignature: boolean;
  category?: string;
  active: boolean;
}

export interface ContentAsset {
  _id?: Id;
  businessId: Id;
  kind: "reel" | "gbp_photo" | "caption_pack" | "menu_spotlight";
  menuItemId?: Id;
  captionEn: string;
  captionHi: string;
  festivalKey?: string;
  scheduledAt?: Date;
  status: "draft" | "scheduled" | "posted";
  createdAt: Date;
}

export interface FestivalEvent {
  _id?: Id;
  key: string;
  label: string;
  date: Date;
  region?: string;
  suggestedTemplateKey: string;
  suggestedMechanic: Offer["mechanic"];
  leadDays: number;
}

export interface FestivalTrigger {
  _id?: Id;
  businessId: Id;
  festivalKey: string;
  festivalLabel: string;
  fireAt: Date;
  draftCampaignId?: Id;
  status: "pending" | "approved" | "dismissed" | "fired";
  createdAt: Date;
}

export interface InfluencerLead {
  _id?: Id;
  handle: string;
  platform: "instagram" | "youtube";
  followers: number;
  engagementRate: number;
  neighborhood?: string;
  city: string;
  cuisineTags: string[];
  rateBandCents: number;
  barterOk: boolean;
}

export interface InfluencerDeal {
  _id?: Id;
  businessId: Id;
  influencerHandle: string;
  stage: "contacted" | "agreed" | "visited" | "delivered" | "paid";
  feeCents: number;
  deliverables: string;
  code?: string;
  resultWalkIns: number;
  createdAt: Date;
}

export interface WalletTransaction {
  _id?: Id;
  businessId: Id;
  kind: "topup" | "debit_walkin" | "refund" | "credit_founder";
  amountCents: number; // +topup, -debit
  redemptionId?: Id;
  campaignId?: Id;
  sourceChannel?: string;
  balanceAfterCents: number;
  createdAt: Date;
}

export interface AttributionEvent {
  _id?: Id;
  businessId: Id;
  source: "broadcast" | "gbp_post" | "campaign" | "influencer" | "festival" | "spot_feed" | "counter";
  campaignId?: Id;
  redemptionId?: Id;
  walkIn: boolean;
  valueCents: number;
  contactId?: Id;
  createdAt: Date;
}

export interface GrowthSnapshot {
  _id?: Id;
  businessId: Id;
  periodStart: Date;
  walkIns: number;
  costPerWalkInCents: number;
  repeatVisitRate: number;
  reviewVelocity: number;
  starAvg: number;
  gbpViews: number;
  optInListSize: number;
  computedAt: Date;
}

// ===========================================================================
// Spot Ads - hyperlocal CPC advertising (built, gated by ads.enabled, dark by
// default). Businesses run geo-targeted ads; charged per click off the wallet.
// ===========================================================================

export type AdPlacement = "feed" | "banner" | "moment";
export type AdPricing = "cpc" | "cpm";
export type AdStatus = "draft" | "pending" | "active" | "paused" | "rejected" | "ended";

export interface Ad {
  _id?: Id;
  businessId: Id;
  headline: string;
  body?: string;
  ctaLabel: string;        // Visit | Claim offer | Call | WhatsApp
  ctaHref?: string;        // destination (business page / offer / external)
  coverSeed: string;
  // targeting: a user sees an ad only if they fall inside this target
  city?: string;
  neighborhood?: string;
  radiusKm?: number;
  location?: GeoPoint;
  interests?: string[];
  // placement + pricing
  placements: AdPlacement[];
  pricing: AdPricing;
  rateCents: number;       // per click (cpc) or per 1000 impressions (cpm)
  budgetCents: number;
  dailyCapCents?: number;
  spentCents: number;
  impressions: number;
  clicks: number;
  status: AdStatus;
  rejectionReason?: string;
  createdAt: Date;
  reviewedAt?: Date;
  reviewedBy?: Id;
}

export interface AdEvent {
  _id?: Id;
  adId: Id;
  businessId: Id;
  userId?: Id;
  type: "impression" | "click";
  costCents: number;
  placement?: AdPlacement;
  createdAt: Date;
}

// Dating card prompts (users.datingPrompts) and the opener shown to new matches (users.openingQuestion).
export interface DatingPrompt {
  q: string;
  a: string;
}

// merged into User above (declaration merging keeps this edit append-only)
export interface User {
  datingPrompts?: DatingPrompt[];
  openingQuestion?: string;
}

// Dating details and filters (see lib/datingProfile)
export interface User {
  datingDetails?: import("./datingProfile").DatingDetails;
  datingFilters?: import("./datingProfile").DatingFilters;
}

// Dating is opt-in (see lib/datingAccess)
export interface User {
  datingJoinedAt?: Date;
  datingPledgedAt?: Date;
  datingOff?: boolean;
}

// sign out everywhere, and when the gender last changed
export interface User {
  sessionVersion?: number; // bumped by "log out everywhere": older cookies stop working
  genderChangedAt?: Date;
  cityRank?: { city: string; rank: number }; // founding place, saved once
}
