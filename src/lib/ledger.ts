import { ObjectId } from "mongodb";
import { db } from "./collections";
import type { Business, Offer, Redemption, AttributionEvent } from "./types";

type Cols = Awaited<ReturnType<typeof db>>;

// Map a redemption's customer-facing channel to an attribution source bucket.
const SOURCE_MAP: Record<string, AttributionEvent["source"]> = {
  whatsapp: "broadcast",
  gbp: "gbp_post",
  instagram: "campaign",
  facebook: "campaign",
  influencer: "influencer",
  festival: "festival",
  spot: "spot_feed",
  counter: "counter",
};

/**
 * Records the money + attribution side-effects of a confirmed walk-in. Called by
 * the redeem routes AFTER the wallet has been debited. Writes a wallet debit line
 * and an attribution event so every rupee spent maps back to the channel that
 * produced the walk-in (this is what makes cost-per-walk-in real per channel).
 */
export async function recordWalkIn(
  cols: Cols,
  args: { biz: Business; offer: Offer; redemption: Redemption; balanceAfterCents: number }
) {
  const { biz, offer, redemption, balanceAfterCents } = args;
  const campaignId = offer.campaignId ?? redemption.campaignId;
  const source = SOURCE_MAP[redemption.sourceChannel ?? "counter"] ?? "counter";
  const now = new Date();
  await cols.walletTransactions.insertOne({
    _id: new ObjectId(), businessId: biz._id!, kind: "debit_walkin",
    amountCents: -offer.perRedemptionCents, redemptionId: redemption._id,
    campaignId, sourceChannel: redemption.sourceChannel, balanceAfterCents, createdAt: now,
  });
  await cols.attributionEvents.insertOne({
    _id: new ObjectId(), businessId: biz._id!, source, campaignId, redemptionId: redemption._id,
    walkIn: true, valueCents: offer.perRedemptionCents, contactId: redemption.contactId, createdAt: now,
  });
}

/** Records a wallet top-up as a ledger line. Called after the balance is credited. */
export async function recordTopup(cols: Cols, businessId: ObjectId, amountCents: number, balanceAfterCents: number) {
  await cols.walletTransactions.insertOne({
    _id: new ObjectId(), businessId, kind: "topup", amountCents, balanceAfterCents, createdAt: new Date(),
  });
}
