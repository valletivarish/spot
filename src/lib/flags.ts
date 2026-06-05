import { hashString } from "./utils";
import type { Flag, FlagRule, FlagClass } from "./types";

export interface FlagDef {
  key: string;
  label: string;
  description: string;
  group: string;
  klass: FlagClass;
  defaultEnabled: boolean;
}

/**
 * The control plane. Every capability ships in code; this list is the
 * default-state table from strategy §15.3. Wedge + social + safety default ON;
 * the marketing / monetization / vertical layer ships dark (OFF) and the
 * founder flips it on later from the console.
 */
export const FLAG_DEFS: FlagDef[] = [
  // --- Wedge (ON) ---
  { key: "spots", label: "Spots (activities)", description: "Core activity discovery + RSVP wedge.", group: "wedge", klass: "A", defaultEnabled: true },
  { key: "spots.recurrence", label: "Recurring spots", description: "Weekly/biweekly series that anchor groups.", group: "wedge", klass: "A", defaultEnabled: true },
  { key: "spots.map", label: "Map discovery", description: "Map view of nearby spots.", group: "wedge", klass: "A", defaultEnabled: true },
  { key: "spots.waitlist", label: "Waitlist + spots-left", description: "Capacity, waitlist, auto-promote.", group: "wedge", klass: "A", defaultEnabled: true },
  { key: "groups", label: "Groups / communities", description: "Permanent community pages.", group: "wedge", klass: "A", defaultEnabled: true },
  // --- Social (ON) ---
  { key: "feed", label: "Home feed", description: "Local-first posts feed.", group: "social", klass: "A", defaultEnabled: true },
  { key: "feed.polls", label: "Polls", description: "Poll posts.", group: "social", klass: "A", defaultEnabled: true },
  { key: "feed.checkin", label: "Venue check-in", description: "Check in at a real venue.", group: "social", klass: "A", defaultEnabled: true },
  { key: "vibes", label: "Vibe rooms", description: "Live local/interest chat rooms (no coins).", group: "social", klass: "A", defaultEnabled: false },
  { key: "vibes.audio", label: "Vibe audio rooms", description: "Voice in rooms.", group: "social", klass: "B", defaultEnabled: false },
  { key: "recaps", label: "Recaps", description: "Activity-bound photo moments.", group: "social", klass: "A", defaultEnabled: false },
  { key: "scout", label: "Scout helper", description: "Heuristic find people/plans/groups.", group: "social", klass: "A", defaultEnabled: false },
  { key: "chats", label: "Chats", description: "Activity/group/DM messaging.", group: "social", klass: "A", defaultEnabled: true },
  // --- Reputation / gamification ---
  { key: "streaks", label: "Streaks", description: "Consecutive-week streaks.", group: "engagement", klass: "A", defaultEnabled: true },
  { key: "badges", label: "Badges", description: "Identity badges.", group: "engagement", klass: "A", defaultEnabled: true },
  { key: "reputation", label: "Organizer reputation", description: "Host ratings + attendance %.", group: "engagement", klass: "A", defaultEnabled: true },
  // --- Safety (ON) ---
  { key: "safety.report", label: "Report", description: "Report users/content.", group: "safety", klass: "A", defaultEnabled: true },
  { key: "safety.block", label: "Block", description: "Block users.", group: "safety", klass: "A", defaultEnabled: true },
  { key: "safety.womenOnly", label: "Women-only mode", description: "Women-only spots + groups + filter.", group: "safety", klass: "A", defaultEnabled: true },
  { key: "verify.photo", label: "Photo verification", description: "Selfie match verification.", group: "safety", klass: "B", defaultEnabled: false },
  { key: "verify.id", label: "ID verification", description: "Government ID badge.", group: "safety", klass: "B", defaultEnabled: false },
  // --- Growth ---
  { key: "growth.invite", label: "Invite / share", description: "WhatsApp share cards + deep links.", group: "growth", klass: "A", defaultEnabled: true },
  { key: "growth.ambassador", label: "City Captain program", description: "Ambassador roles + perks.", group: "growth", klass: "C", defaultEnabled: false },
  // --- Marketing / monetization (OFF, flip later) ---
  { key: "biz.profiles", label: "Business profiles", description: "Claimable venue/business pages.", group: "marketing", klass: "C", defaultEnabled: false },
  { key: "biz.claim", label: "Business claim", description: "Owners claim a listing.", group: "marketing", klass: "C", defaultEnabled: false },
  { key: "biz.subscriptions", label: "Business subscriptions", description: "Paid SMB tiers.", group: "marketing", klass: "B", defaultEnabled: false },
  { key: "ads.promotedSpots", label: "Promoted spots", description: "Sponsored activities in discovery.", group: "marketing", klass: "A", defaultEnabled: false },
  { key: "ads.promotedListings", label: "Promoted listings", description: "Sponsored business listings.", group: "marketing", klass: "A", defaultEnabled: false },
  { key: "ads.sponsoredPosts", label: "Sponsored posts", description: "Brand posts in feed.", group: "marketing", klass: "C", defaultEnabled: false },
  { key: "ads.coupons", label: "Coupons / offers", description: "Local offers distribution.", group: "marketing", klass: "B", defaultEnabled: false },
  { key: "ads.enabled", label: "Spot Ads (CPC engine)", description: "The hyperlocal ad layer: businesses run geo-targeted ads, charged per click. One switch for the whole thing. Dark until you have the users.", group: "marketing", klass: "A", defaultEnabled: false },
  { key: "pay.enabled", label: "Payments", description: "Real-money payments (Razorpay/UPI).", group: "monetization", klass: "B", defaultEnabled: false },
  { key: "pay.venueBooking", label: "Venue booking + commission", description: "Slot booking with commission.", group: "monetization", klass: "B", defaultEnabled: false },
  { key: "pay.ticketing", label: "Tournament ticketing", description: "Paid event entry.", group: "monetization", klass: "C", defaultEnabled: false },
  // --- Verticals (OFF) ---
  { key: "vertical.classes", label: "Workshops / classes", description: "Paid classes vertical.", group: "verticals", klass: "A", defaultEnabled: false },
  { key: "vertical.coaches", label: "Coach marketplace", description: "Trainer/coach booking.", group: "verticals", klass: "C", defaultEnabled: false },
  { key: "vertical.events", label: "Local events", description: "Concerts/comedy/pop-ups.", group: "verticals", klass: "A", defaultEnabled: false },
  // --- AI / intelligence (OFF) ---
  { key: "ai.recommendations", label: "ML recommendations", description: "Switch Scout heuristics to ML.", group: "ai", klass: "A", defaultEnabled: false },
  { key: "ai.search", label: "NL search", description: "Natural-language activity search.", group: "ai", klass: "A", defaultEnabled: false },
  // --- i18n (OFF) ---
  { key: "i18n.hindi", label: "Hindi UI", description: "Hindi localization.", group: "i18n", klass: "D", defaultEnabled: false },
  { key: "i18n.regional", label: "Regional languages", description: "Kannada/Tamil/Telugu/Marathi.", group: "i18n", klass: "D", defaultEnabled: false },
];

export interface FlagContext {
  userId?: string;
  city?: string;
  neighborhood?: string;
  cohorts?: string[];
}

/**
 * Resolve a flag for a context. Precedence (most specific wins):
 *   user > cohort > neighborhood > city > global rule > default.
 * Percentage rollouts bucket on a stable hash of (key + userId).
 */
export function resolveFlag(
  flag: Pick<Flag, "key" | "defaultEnabled" | "rules">,
  ctx: FlagContext
): boolean {
  const rules = flag.rules ?? [];
  const order: FlagRule["scope"][] = ["user", "cohort", "neighborhood", "city", "global"];

  for (const scope of order) {
    const matches = rules.filter((r) => r.scope === scope && ruleMatches(r, ctx));
    for (const r of matches) {
      if (typeof r.percentage === "number") {
        const bucket = hashString(`${flag.key}:${ctx.userId ?? "anon"}`) % 100;
        return bucket < r.percentage;
      }
      return r.enabled;
    }
  }
  return flag.defaultEnabled;
}

function ruleMatches(r: FlagRule, ctx: FlagContext): boolean {
  switch (r.scope) {
    case "global":
      return true;
    case "city":
      return !!ctx.city && r.value === ctx.city;
    case "neighborhood":
      return !!ctx.neighborhood && r.value === ctx.neighborhood;
    case "cohort":
      return !!ctx.cohorts && !!r.value && ctx.cohorts.includes(r.value);
    case "user":
      return !!ctx.userId && r.value === ctx.userId;
    default:
      return false;
  }
}

export function defaultFlagMap(): Record<string, boolean> {
  return Object.fromEntries(FLAG_DEFS.map((f) => [f.key, f.defaultEnabled]));
}
