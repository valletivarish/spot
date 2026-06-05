import { ObjectId } from "mongodb";
import { db } from "@/lib/collections";
import { getCurrentUser } from "@/lib/session";
import { flagsFor, json, fail } from "@/lib/api";
import { FESTIVALS_2026 } from "@/lib/marketing";

// The TodayCockpit data: hero KPIs + action cards + module counts. Owner-only.
export async function GET(_req: Request, ctx: RouteContext<"/api/businesses/[id]/marketing">) {
  const user = await getCurrentUser();
  const flags = await flagsFor(user);
  if (!flags["biz.profiles"]) return fail("Not available", 404);
  const { id } = await ctx.params;
  if (!ObjectId.isValid(id)) return fail("Not found", 404);
  const cols = await db();
  const biz = await cols.businesses.findOne({ _id: new ObjectId(id) });
  if (!biz) return fail("Not found", 404);
  if (biz.ownerId?.toString() !== user!._id!.toString()) return fail("Only the owner can manage this", 403);

  const bid = biz._id!;
  const weekAgo = new Date(Date.now() - 7 * 86400e3);

  const [redeemedWeek, offers, contactsTotal, optedIn, reviewsToReply, campaignsLive, broadcasts, influencerDeals] = await Promise.all([
    cols.redemptions.find({ businessId: bid, status: "redeemed", redeemedAt: { $gte: weekAgo } }).toArray(),
    cols.offers.find({ businessId: bid }).toArray(),
    cols.customerContacts.countDocuments({ businessId: bid }),
    cols.customerContacts.countDocuments({ businessId: bid, optInStatus: "opted_in" }),
    cols.reviews.countDocuments({ businessId: bid, replyStatus: "none" }),
    cols.campaigns.countDocuments({ businessId: bid, status: { $in: ["live", "scheduled"] } }),
    cols.broadcasts.countDocuments({ businessId: bid }),
    cols.influencerDeals.countDocuments({ businessId: bid }),
  ]);

  const offerById = new Map(offers.map((o) => [o._id!.toString(), o]));
  const walkIns = redeemedWeek.length;
  const spentCents = redeemedWeek.reduce((n, r) => n + (offerById.get(r.offerId.toString())?.perRedemptionCents ?? 0), 0);
  const costPerWalkInCents = walkIns ? Math.round(spentCents / walkIns) : 0;
  const activeOffers = offers.filter((o) => o.status === "active").length;

  const now = Date.now();
  const nextFest = FESTIVALS_2026.map((f) => ({ ...f, t: new Date(f.date).getTime() })).filter((f) => f.t > now).sort((a, b) => a.t - b.t)[0];
  const festDays = nextFest ? Math.ceil((nextFest.t - now) / 86400e3) : null;

  const cards: { id: string; kind: string; title: string; hint: string; href: string }[] = [];
  if (reviewsToReply) cards.push({ id: "reviews", kind: "reviews", title: `${reviewsToReply} new review${reviewsToReply > 1 ? "s" : ""} to reply`, hint: "A quick reply lifts your rating.", href: `/business/${id}/marketing/reviews` });
  if (nextFest && festDays != null && festDays <= nextFest.leadDays) cards.push({ id: "festival", kind: "festival", title: `${nextFest.label} in ${festDays} days`, hint: "Plan a festival campaign now.", href: `/business/${id}/marketing/calendar` });
  if (optedIn > 0) cards.push({ id: "broadcast", kind: "broadcast", title: `Send today's special to ${optedIn} regulars`, hint: "WhatsApp gets 90%+ open rates.", href: `/business/${id}/marketing/broadcasts` });
  if (!activeOffers) cards.push({ id: "offer", kind: "offer", title: "Launch your first offer", hint: "Pay only when a customer walks in.", href: `/business/${id}/marketing/campaigns` });
  if (contactsTotal === 0) cards.push({ id: "contacts", kind: "contacts", title: "Start collecting your customer list", hint: "Put a table QR to own your regulars.", href: `/business/${id}/marketing/contacts` });

  return json({
    business: { id: bid.toString(), name: biz.name, foodType: biz.foodType ?? biz.bizType ?? biz.category, neighborhood: biz.neighborhood, status: biz.status, rejectionReason: biz.rejectionReason },
    kpis: { walkInsThisWeek: walkIns, costPerWalkInCents, walletBalanceCents: biz.walletBalanceCents ?? 0, newReviews: reviewsToReply, optInList: optedIn },
    counts: { activeOffers, campaignsLive, contacts: contactsTotal, broadcasts, influencerDeals, reviewsToReply },
    cards,
  });
}
