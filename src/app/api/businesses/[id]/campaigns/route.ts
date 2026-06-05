import { ObjectId } from "mongodb";
import { db } from "@/lib/collections";
import { getCurrentUser } from "@/lib/session";
import { flagsFor, json, fail } from "@/lib/api";
import { templateByKey, fillCaption } from "@/lib/marketing";
import type { Campaign, Offer } from "@/lib/types";

async function requireOwner(id: string) {
  const user = await getCurrentUser();
  const flags = await flagsFor(user);
  if (!flags["biz.profiles"]) return { err: fail("Not available", 404) };
  if (!ObjectId.isValid(id)) return { err: fail("Not found", 404) };
  const cols = await db();
  const biz = await cols.businesses.findOne({ _id: new ObjectId(id) });
  if (!biz) return { err: fail("Not found", 404) };
  if (!user || biz.ownerId?.toString() !== user._id!.toString()) return { err: fail("Only the owner can manage this", 403) };
  return { cols, biz, user };
}

export async function GET(_req: Request, ctx: RouteContext<"/api/businesses/[id]/campaigns">) {
  const { id } = await ctx.params;
  const r = await requireOwner(id);
  if ("err" in r) return r.err;
  const { cols, biz } = r;
  const campaigns = await cols.campaigns.find({ businessId: biz._id }).sort({ createdAt: -1 }).toArray();
  const offerIds = campaigns.map((c) => c.offerId).filter(Boolean) as ObjectId[];
  const offers = offerIds.length ? await cols.offers.find({ _id: { $in: offerIds } }).toArray() : [];
  const offerById = new Map(offers.map((o) => [o._id!.toString(), o]));
  return json({
    bizType: biz.bizType ?? biz.category,
    campaigns: campaigns.map((c) => {
      const o = c.offerId ? offerById.get(c.offerId.toString()) : undefined;
      return {
        id: c._id!.toString(), type: c.type, title: c.title, status: c.status, channels: c.channels,
        claimedCount: o?.claimedCount ?? 0, redeemedCount: o?.redeemedCount ?? 0,
        perRedemption: o ? Math.round(o.perRedemptionCents) / 100 : 0,
        createdAt: c.createdAt,
      };
    }),
  });
}

export async function POST(req: Request, ctx: RouteContext<"/api/businesses/[id]/campaigns">) {
  const { id } = await ctx.params;
  const r = await requireOwner(id);
  if ("err" in r) return r.err;
  const { cols, biz } = r;
  // A business cannot spend money or reach diners until a founder approves it.
  if (biz.status !== "approved") return fail("Your business is still under review. You can launch campaigns once it is approved.", 403);

  const b = await req.json().catch(() => ({}));
  const tpl = templateByKey(b.templateKey);
  if (!b.title || !b.deal) return fail("Add an offer title and the deal");
  const channels: Campaign["channels"] = Array.isArray(b.channels) && b.channels.length ? b.channels : ["spot_feed"];
  const now = new Date();

  // 1) the offer (rides the existing pay-per-walk-in spine + feed)
  const offer: Offer = {
    _id: new ObjectId(),
    businessId: biz._id!,
    title: String(b.title).trim(),
    deal: String(b.deal).trim(),
    category: biz.category,
    neighborhood: biz.neighborhood,
    city: biz.city,
    location: biz.location,
    radiusKm: Number(b.radiusKm) || 3,
    perRedemptionCents: Math.round((Number(b.perRedemptionRupees) || tpl?.perWalkInRupees || 20) * 100),
    validFrom: now,
    validTo: new Date(now.getTime() + (Number(b.validDays) || 14) * 86400e3),
    redemptionCap: Number(b.redemptionCap) || 100,
    claimedCount: 0,
    redeemedCount: 0,
    status: "active",
    mechanic: b.mechanic ?? tpl?.defaultMechanic,
    createdAt: now,
  };

  // 2) the campaign
  const campaign: Campaign = {
    _id: new ObjectId(),
    businessId: biz._id!,
    type: (tpl?.type ?? "launch"),
    templateKey: b.templateKey,
    title: String(b.title).trim(),
    offerId: offer._id,
    channels,
    status: "live",
    scheduleAt: now,
    createdAt: now,
  };
  offer.campaignId = campaign._id!;

  await cols.offers.insertOne(offer);
  await cols.campaigns.insertOne(campaign);

  // 3) fan out to channels (simulated scheduling; live = adapter credential swap)
  if (channels.includes("gbp")) {
    await cols.gbpPosts.insertOne({
      _id: new ObjectId(), businessId: biz._id!, campaignId: campaign._id!, offerId: offer._id!,
      body: `${offer.title}. ${offer.deal}`, publishAt: now, status: "scheduled", createdAt: now,
    });
  }
  if (channels.includes("whatsapp")) {
    const audience = await cols.customerContacts.countDocuments({ businessId: biz._id, optInStatus: "opted_in" });
    await cols.broadcasts.insertOne({
      _id: new ObjectId(), businessId: biz._id!, campaignId: campaign._id!, templateKey: tpl?.key ?? "todays_special",
      sendWindow: "next", audienceSize: audience, sentCount: 0, readCount: 0, redeemedCount: 0,
      status: "scheduled", createdAt: now,
    });
  }
  if (channels.includes("instagram") || channels.includes("facebook")) {
    const vars = { offer: offer.title, area: biz.neighborhood };
    await cols.contentAssets.insertOne({
      _id: new ObjectId(), businessId: biz._id!, kind: "reel",
      captionEn: fillCaption(tpl?.captionEn ?? "{offer}", vars), captionHi: fillCaption(tpl?.captionHi ?? "{offer}", vars),
      status: "scheduled", scheduledAt: now, createdAt: now,
    });
  }

  return json({ id: campaign._id!.toString(), offerId: offer._id!.toString() }, { status: 201 });
}
