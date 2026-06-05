import { ObjectId } from "mongodb";
import { db } from "@/lib/collections";
import { getCurrentUser } from "@/lib/session";
import { flagsFor, json, fail } from "@/lib/api";

const CHANNEL_LABEL: Record<string, string> = {
  whatsapp: "WhatsApp", gbp: "Google", instagram: "Instagram", facebook: "Facebook",
  influencer: "Influencer", festival: "Festival", spot: "Spot feed", counter: "At counter",
};

// Growth tracker: cost-per-walk-in, repeat rate, per-channel attribution, and the
// wallet ledger. The truth screen for "did this marketing actually pay back?".
export async function GET(_req: Request, ctx: RouteContext<"/api/businesses/[id]/growth">) {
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

  const [redeemed, offers, optInList, ledgerDocs] = await Promise.all([
    cols.redemptions.find({ businessId: bid, status: "redeemed" }).toArray(),
    cols.offers.find({ businessId: bid }).toArray(),
    cols.customerContacts.countDocuments({ businessId: bid, optInStatus: "opted_in" }),
    cols.walletTransactions.find({ businessId: bid }).sort({ createdAt: -1 }).limit(25).toArray(),
  ]);

  const feeOf = new Map(offers.map((o) => [o._id!.toString(), o.perRedemptionCents]));
  const walkIns = redeemed.length;
  const spentCents = redeemed.reduce((n, r) => n + (feeOf.get(r.offerId.toString()) ?? 0), 0);
  const costPerWalkInCents = walkIns ? Math.round(spentCents / walkIns) : 0;
  const walkInsThisWeek = redeemed.filter((r) => r.redeemedAt && r.redeemedAt >= weekAgo).length;

  // repeat rate: share of distinct customers who walked in more than once
  const perUser = new Map<string, number>();
  for (const r of redeemed) { const u = r.userId.toString(); perUser.set(u, (perUser.get(u) ?? 0) + 1); }
  const distinct = perUser.size;
  const repeatCustomers = [...perUser.values()].filter((n) => n > 1).length;
  const repeatRatePct = distinct ? Math.round((repeatCustomers / distinct) * 100) : 0;

  // per-channel attribution from the redemptions' source
  const byCh = new Map<string, { walkIns: number; spentCents: number }>();
  for (const r of redeemed) {
    const ch = r.sourceChannel ?? "counter";
    const e = byCh.get(ch) ?? { walkIns: 0, spentCents: 0 };
    e.walkIns += 1; e.spentCents += feeOf.get(r.offerId.toString()) ?? 0;
    byCh.set(ch, e);
  }
  const byChannel = [...byCh.entries()]
    .map(([ch, e]) => ({ channel: ch, label: CHANNEL_LABEL[ch] ?? ch, walkIns: e.walkIns, spentCents: e.spentCents }))
    .sort((a, b) => b.walkIns - a.walkIns);

  return json({
    kpis: {
      walkInsTotal: walkIns, walkInsThisWeek, costPerWalkInCents,
      spentTotalCents: spentCents, walletBalanceCents: biz.walletBalanceCents ?? 0,
      repeatRatePct, distinctCustomers: distinct, optInListSize: optInList,
    },
    byChannel,
    ledger: ledgerDocs.map((t) => ({
      id: t._id!.toString(), kind: t.kind, amountCents: t.amountCents,
      balanceAfterCents: t.balanceAfterCents, sourceChannel: t.sourceChannel,
      createdAt: t.createdAt.toISOString(),
    })),
  });
}
