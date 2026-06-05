/**
 * Non-destructive migration for the role-gated "Spot for Business" model.
 * Upgrades existing businesses in place (adds status + bizType) and seeds a few
 * pending food businesses for the founder approval queue — WITHOUT wiping users,
 * sessions, or any other data. Idempotent. Run with: pnpm tsx scripts/migrate-business-roles.ts
 */
import { ObjectId } from "mongodb";
import { getDb } from "../src/lib/db";

const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const CAT2BIZ: Record<string, string> = { gym: "gym", cafe: "cafe", "box-cricket": "other", gaming: "other", badminton: "other", restaurant: "restaurant", pub: "pub" };

async function main() {
  const d = await getDb();
  const biz = d.collection("businesses");
  const users = d.collection("users");

  // 1) Upgrade existing businesses: approve them and give them a food/local bizType.
  const existing = await biz.find({}).toArray();
  let upgraded = 0;
  for (const b of existing) {
    const set: Record<string, unknown> = {};
    if (!b.status) { set.status = "approved"; set.verified = true; }
    if (!b.bizType) set.bizType = CAT2BIZ[b.category as string] ?? "other";
    if (!b.contactName) set.contactName = "Manager";
    if (!b.contactPhone) set.contactPhone = "90000 00000";
    if (Object.keys(set).length) { await biz.updateOne({ _id: b._id }, { $set: set }); upgraded++; }
  }

  // 2) Seed pending food businesses (idempotent by name).
  const hyd = await users.find({ city: "Hyderabad" }).limit(6).toArray();
  const anyUser = hyd.length ? hyd : await users.find({}).limit(6).toArray();
  const PENDING = [
    { name: "Sunrise Café, Sitaphalmandi", bizType: "cafe", nb: "Sitaphalmandi", city: "Hyderabad", contactName: "Ravi Kumar", contactPhone: "98765 43210", address: "12-3-45, Main Road, Sitaphalmandi" },
    { name: "The Brew House, Madhapur", bizType: "pub", nb: "Madhapur", city: "Hyderabad", contactName: "Sneha Reddy", contactPhone: "91234 56780", address: "Road No 36, near Jubilee check post" },
    { name: "Paradise Biryani Express", bizType: "qsr", nb: "Gachibowli", city: "Hyderabad", contactName: "Imran Khan", contactPhone: "99887 76655", gstin: "36ABCDE1234F1Z5", address: "DLF Cyber City, Gachibowli" },
  ];
  const ownerIds: ObjectId[] = [];
  let added = 0;
  for (let i = 0; i < PENDING.length; i++) {
    const p = PENDING[i];
    if (await biz.findOne({ name: p.name })) continue;
    const owner = anyUser[i % Math.max(1, anyUser.length)];
    if (owner?._id) ownerIds.push(owner._id);
    await biz.insertOne({
      _id: new ObjectId(), name: p.name, category: p.bizType, bizType: p.bizType,
      neighborhood: p.nb, city: p.city, ownerId: owner?._id, walletBalanceCents: 0,
      verified: false, status: "pending", contactName: p.contactName, contactPhone: p.contactPhone,
      address: p.address, gstin: (p as { gstin?: string }).gstin, photoSeed: slug(p.name),
      subscriptionTier: "free", appliedAt: new Date(), createdAt: new Date(),
    });
    added++;
  }

  // 3) Grant the "business" role to every owner so the portal routes them correctly.
  const owners = (await biz.find({ ownerId: { $exists: true } }).toArray()).map((b) => b.ownerId).filter(Boolean) as ObjectId[];
  const allOwners = [...new Set([...owners, ...ownerIds].map((o) => o.toString()))].map((s) => new ObjectId(s));
  if (allOwners.length) await users.updateMany({ _id: { $in: allOwners } }, { $addToSet: { roles: "business" } });

  console.log(`Migrated: ${upgraded} businesses upgraded, ${added} pending added, ${allOwners.length} owners granted the business role.`);
  process.exit(0);
}

main().catch((e) => { console.error(e); process.exit(1); });
