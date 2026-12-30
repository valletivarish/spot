import { ObjectId, type AnyBulkWriteOperation, type Db, type Document } from "mongodb";
import { leaveGroup } from "./groupLeave";
import { notify } from "./notify";

/** Stands in for a deleted person inside rows other people keep (a chat's members, who wrote a message). It is a valid id that no account has. */
export const DELETED_ID = "000000000000000000000000";

/** A business of theirs still holds money: the wallet has to be settled with us first. */
export const holdsMoney = (d: Db, userId: string) =>
  d.collection("businesses").findOne({ ownerId: { $in: [userId, new ObjectId(userId)] }, walletBalanceCents: { $gt: 0 } }, { projection: { _id: 1 } });

const chunks = <T,>(xs: T[], n = 200) => Array.from({ length: Math.ceil(xs.length / n) }, (_, i) => xs.slice(i * n, i * n + n));

/**
 * Deletes an account and everything that is theirs. Every step only looks for rows that still carry their id, so a
 * crash half way is finished by calling it again, and the user row goes last (they can still sign in to retry).
 *
 * What happens to each collection that holds a user id:
 *  activities       hosted plans still to come are cancelled and everyone going is told; every hosted plan then loses its host (organizerId null); RSVPs and chatSilenced entries removed
 *  groups           left like a normal leave (longest member takes over, empty group closes); createdBy removed
 *  posts            theirs deleted with their comments and the notifications about them; their likes and poll votes removed from other posts
 *  comments         theirs deleted, and the comment count of each post they commented on is set from what is left
 *  recaps           theirs deleted; their likes removed
 *  vibes            removed from participants, hostId removed; vibeMessages of theirs deleted
 *  convos/messages  a thread the other person never wrote in is deleted; otherwise it stays for them, closed and marked deleted, with DELETED_ID where the person was (members, lastFrom, closedBy, request.from, message fromId), and their three answers removed
 *  waves, chats, chatMessages (older)   deleted
 *  friendships, follows                 deleted
 *  datingLikes, datingMatches           deleted either way round; closedIds/passedIds/blockedIds in other users' rows lose their id
 *  notifications    to them and from them (actorId) deleted
 *  planMessages     theirs deleted, reportedBy entries removed; planMutes either way deleted
 *  tableSignups, tables                 sign-up deleted, removed from memberIds
 *  tableAgain       their picks deleted, and picks of them removed
 *  addaVotes        their answers deleted, and removed from other people's fours
 *  redemptions      unredeemed codes deleted; redeemed ones are billing records and stay with userId replaced by a fresh id
 *  adEvents         theirs deleted
 *  businesses       ones they own are suspended (ads ended), ownerId and contact name and phone removed; the wallet must be empty first (holdsMoney)
 *  walletTransactions, attributionEvents  kept as they are (they hold no person)
 *  reports          about them: kept for moderation, with the quoted text removed; made by them: kept with fromId set to DELETED_ID and the text removed
 *  photos           all deleted
 *  flags            user-scoped rules for them removed
 *  customerContacts rows with their phone number deleted (and their opt-in ledger rows)
 *  locationFlags    deleted
 *  rateLimits       their counters deleted
 *  audit            left alone (a record of what staff did, which holds the id only as a target)
 *  users            last
 */
export async function deleteAccount(d: Db, userId: string): Promise<void> {
  const oid = new ObjectId(userId);
  const both = [userId, oid];
  const me = await d.collection("users").findOne({ _id: oid }, { projection: { phone: 1 } });
  if (!me) return;
  const now = new Date();

  // 1. plans: cancel what is still to come, then nobody hosts any of them
  const hosted = await d.collection("activities").find({ organizerId: { $in: both }, status: { $ne: "cancelled" } }, { projection: { title: 1, startAt: 1, durationMins: 1, rsvps: 1 } }).toArray();
  for (const a of hosted) {
    if (+new Date(a.startAt as Date) + (Number(a.durationMins) || 60) * 6e4 <= +now) continue;
    const r = await d.collection("activities").updateOne({ _id: a._id, status: { $ne: "cancelled" } }, { $set: { status: "cancelled", cancelledAt: now } });
    if (!r.modifiedCount) continue;
    for (const g of ((a.rsvps as { userId: string; status: string }[]) ?? []).filter((x) => x.status === "in" && String(x.userId) !== userId))
      await notify(String(g.userId), "plan-cancelled", `${a.title} was cancelled because the host left Spot`, `/meet/plans/${a._id}`);
    await d.collection("planMessages").insertOne({ planId: String(a._id), system: true, text: "The host cancelled this plan", createdAt: now });
  }
  await d.collection("activities").updateMany({ organizerId: { $in: both } }, { $set: { organizerId: null } });
  await d.collection("activities").updateMany({ "rsvps.userId": { $in: both } }, { $pull: { rsvps: { userId: { $in: both } } } } as never);
  await d.collection("activities").updateMany({ chatSilenced: { $in: both } }, { $pull: { chatSilenced: { $in: both } } } as never);

  // 2. groups
  for (const g of await d.collection("groups").find({ "members.userId": { $in: both } }, { projection: { name: 1, members: 1 } }).toArray()) {
    const { heir } = await leaveGroup(d, g._id, userId, g.members as { userId: string; role: string }[]);
    if (heir) await notify(heir, "join", `You run ${g.name} now`, `/meet/groups/${g._id}`);
  }
  await d.collection("groups").updateMany({ createdBy: { $in: both } }, { $unset: { createdBy: "" } });

  // 3. Saturday Table
  await d.collection("tableSignups").deleteMany({ userId });
  await d.collection("locationFlags").deleteMany({ userId });
  await d.collection("addaVotes").deleteMany({ userId });
  await d.collection("addaVotes").updateMany({ team: userId }, { $pull: { team: userId } } as never);
  await d.collection("tableAgain").deleteMany({ userId });
  await d.collection("tableAgain").updateMany({ picks: userId }, { $pull: { picks: userId } } as never);
  await d.collection("tables").updateMany({ againPairs: { $regex: userId } }, { $pull: { againPairs: { $regex: userId } } } as never);
  await d.collection("tables").updateMany({ memberIds: userId }, { $pull: { memberIds: userId } } as never);

  // 4. posts: theirs go with their comments and notifications; their marks on others' posts go
  const mine = (await d.collection("posts").find({ authorId: { $in: both } }, { projection: { _id: 1 } }).toArray()).map((p) => String(p._id));
  for (const ids of chunks(mine)) {
    await d.collection("comments").deleteMany({ postId: { $in: ids } });
    await d.collection("notifications").deleteMany({ href: { $regex: `^/meet\\?post=(${ids.join("|")})(&|$)` } });
    await d.collection("posts").deleteMany({ _id: { $in: ids.map((x) => new ObjectId(x)) } });
  }
  await d.collection("posts").updateMany({ likes: { $in: both } }, { $pull: { likes: { $in: both } } } as never);
  await d.collection("posts").updateMany({ [`poll.votes.${userId}`]: { $exists: true } }, { $unset: { [`poll.votes.${userId}`]: "" } });

  // 5. comments on other people's posts: counts first (set from what is left, so a retry gives the same number), then the rows
  for (const postId of await d.collection("comments").distinct("postId", { authorId: { $in: both } })) {
    const [all, theirs] = await Promise.all([d.collection("comments").countDocuments({ postId }), d.collection("comments").countDocuments({ postId, authorId: { $in: both } })]);
    if (ObjectId.isValid(String(postId))) await d.collection("posts").updateOne({ _id: new ObjectId(String(postId)) }, { $set: { commentCount: Math.max(0, all - theirs) } });
  }
  await d.collection("comments").deleteMany({ authorId: { $in: both } });

  // 6. recaps and rooms
  await d.collection("recaps").deleteMany({ authorId: { $in: both } });
  await d.collection("recaps").updateMany({ likes: { $in: both } }, { $pull: { likes: { $in: both } } } as never);
  await d.collection("vibes").updateMany({ participants: { $in: both } }, { $pull: { participants: { $in: both } } } as never);
  await d.collection("vibes").updateMany({ hostId: { $in: both } }, { $unset: { hostId: "" } });
  await d.collection("vibeMessages").deleteMany({ fromId: { $in: both } });

  // 7. chats: the other person keeps a thread they took part in, closed, with nobody behind the other side
  for (const c of await d.collection("convos").find({ members: userId }).toArray()) {
    const id = String(c._id);
    const other = (c.members as string[]).find((m) => m !== userId)!;
    const theyWrote = other !== DELETED_ID && (await d.collection("messages").countDocuments({ convoId: id, fromId: { $nin: [userId, DELETED_ID] } }, { limit: 1 })) > 0;
    if (!theyWrote) {
      await d.collection("messages").deleteMany({ convoId: id });
      await d.collection("convos").deleteOne({ _id: c._id });
      continue;
    }
    await d.collection("messages").updateMany({ convoId: id, fromId: userId }, { $set: { fromId: DELETED_ID } });
    const swap = (x: unknown) => (x === userId ? DELETED_ID : x);
    await d.collection("convos").updateOne(
      { _id: c._id },
      {
        $set: {
          members: (c.members as string[]).map((m) => swap(m) as string).sort(),
          closed: true, deleted: true, closedAt: now, closedBy: DELETED_ID,
          ...(c.lastFrom === userId ? { lastFrom: DELETED_ID } : {}),
          ...(c.request?.from === userId ? { "request.from": DELETED_ID } : {}),
        },
        $unset: { [`three.${userId}`]: "" },
      },
    );
  }
  for (const c of await d.collection("chats").find({ memberIds: { $in: both } }, { projection: { _id: 1 } }).toArray()) {
    await d.collection("chatMessages").deleteMany({ chatKey: `dm_${c._id}` });
    await d.collection("chats").deleteOne({ _id: c._id });
  }
  await d.collection("chatMessages").deleteMany({ authorId: { $in: both } });
  await d.collection("waves").deleteMany({ $or: [{ fromId: { $in: both } }, { toId: { $in: both } }] });

  // 8. the graph and Dating
  await d.collection("friendships").deleteMany({ members: userId });
  await d.collection("follows").deleteMany({ $or: [{ from: userId }, { to: userId }] });
  await d.collection("datingLikes").deleteMany({ $or: [{ fromId: { $in: both } }, { toId: { $in: both } }] });
  await d.collection("datingMatches").deleteMany({ pair: { $in: both } });
  await d.collection("blocks").deleteMany({ $or: [{ userId: { $in: both } }, { blockedId: { $in: both } }] });
  await d.collection("users").updateMany(
    { $or: [{ blockedIds: { $in: both } }, { closedIds: { $in: both } }, { passedIds: { $in: both } }, { following: { $in: both } }] },
    { $pull: { blockedIds: { $in: both }, closedIds: { $in: both }, passedIds: { $in: both }, following: { $in: both } } } as never,
  );

  // 9. plan chats
  await d.collection("planMessages").deleteMany({ fromId: { $in: both } });
  await d.collection("planMessages").updateMany({ reportedBy: { $in: both } }, { $pull: { reportedBy: { $in: both } } } as never);
  await d.collection("planMutes").deleteMany({ $or: [{ userId: { $in: both } }, { mutedId: { $in: both } }] });

  // 10. notifications to and from them
  await d.collection("notifications").deleteMany({ $or: [{ userId: oid }, { userId: userId as never }, { actorId: oid }, { actorId: userId as never }] });

  // 11. money-side rows
  await d.collection("adEvents").deleteMany({ userId: { $in: both } });
  await d.collection("redemptions").deleteMany({ userId: { $in: both }, status: { $ne: "redeemed" } });
  const kept = await d.collection("redemptions").find({ userId: { $in: both } }, { projection: { _id: 1 } }).toArray();
  if (kept.length)
    await d.collection("redemptions").bulkWrite(kept.map((r): AnyBulkWriteOperation<Document> => ({ updateOne: { filter: { _id: r._id }, update: { $set: { userId: new ObjectId() } } } }))); // fresh, so the one-per-person index is still happy
  for (const b of await d.collection("businesses").find({ ownerId: { $in: both } }, { projection: { _id: 1 } }).toArray()) {
    await d.collection("ads").updateMany({ businessId: { $in: [b._id, String(b._id)] }, status: { $nin: ["ended", "rejected"] } }, { $set: { status: "ended" } });
    await d.collection("businesses").updateOne({ _id: b._id }, { $set: { status: "suspended", verified: false, marketingEnabled: false }, $unset: { ownerId: "", contactName: "", contactPhone: "" } });
  }
  await d.collection("reports").updateMany({ targetId: { $in: both } }, { $unset: { text: "", note: "" } });
  await d.collection("reports").updateMany({ fromId: { $in: both } }, { $set: { fromId: DELETED_ID }, $unset: { text: "", note: "" } });
  await d.collection("reports").updateMany({ reporterId: { $in: both } }, { $set: { reporterId: DELETED_ID }, $unset: { text: "", note: "" } });

  // 12. what is left: photos, flags, contact lists, counters
  await d.collection("photos").deleteMany({ userId: { $in: both } });
  await d.collection("flags").updateMany({ "rules.value": userId }, { $pull: { rules: { scope: "user", value: userId } } } as never);
  if (me.phone) {
    const contacts = (await d.collection("customerContacts").find({ phone: me.phone }, { projection: { _id: 1 } }).toArray()).map((c) => c._id);
    if (contacts.length) {
      await d.collection("optInLedger").deleteMany({ contactId: { $in: contacts } });
      await d.collection("customerContacts").deleteMany({ _id: { $in: contacts } });
    }
  }
  await d.collection("rateLimits").deleteMany({ _id: { $regex: `:${userId}:` } as never });

  // 13. the person, last
  await d.collection("users").deleteOne({ _id: oid });
}
