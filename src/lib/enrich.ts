import { ObjectId } from "mongodb";
import { distanceKm } from "./utils";
import type { User, Activity, Group, Post, Vibe, Recap } from "./types";
import type { UserDTO, ActivityDTO, GroupDTO, PostDTO, VibeDTO, RecapDTO } from "./dto";
import { db } from "./collections";
import { coverFor } from "./covers";

export type UserMap = Map<string, User>;

export async function userMapFor(ids: (ObjectId | undefined)[]): Promise<UserMap> {
  const uniq = [...new Set(ids.filter(Boolean).map((i) => i!.toString()))];
  if (!uniq.length) return new Map();
  const cols = await db();
  const users = await cols.users.find({ _id: { $in: uniq.map((s) => new ObjectId(s)) } }).toArray();
  return new Map(users.map((u) => [u._id!.toString(), u]));
}

export function userDTO(u: User, viewer?: User | null, followers?: number): UserDTO {
  return {
    id: u._id!.toString(),
    name: u.name,
    username: u.username,
    bio: u.bio,
    gender: u.gender,
    avatarSeed: u.avatarSeed,
    neighborhood: u.neighborhood,
    city: u.city,
    interests: u.interests ?? [],
    skills: u.skills ?? [],
    verification: u.verification,
    attended: u.attended ?? 0,
    organized: u.organized ?? 0,
    noShows: u.noShows ?? 0,
    hostRating: Math.round((u.hostRating ?? 0) * 10) / 10,
    ratingCount: u.ratingCount ?? 0,
    badges: u.badges ?? [],
    streak: u.streak ?? 0,
    roles: u.roles ?? [],
    mode: u.mode,
    profileComplete: u.profileComplete ?? 0,
    following: u.following?.length ?? 0,
    followers,
    isFollowing: viewer?.following?.some((id) => id.toString() === u._id?.toString()) ?? false,
  };
}

/** Set of user ids the viewer has co-attended activities with ("people you've met"). */
export async function metSetFor(viewer: User | null): Promise<Set<string>> {
  if (!viewer?._id) return new Set();
  const cols = await db();
  const mine = await cols.activities.find({ "rsvps.userId": viewer._id }).project({ rsvps: 1 }).toArray();
  const met = new Set<string>();
  const me = viewer._id.toString();
  for (const a of mine) {
    for (const r of (a.rsvps ?? []) as { userId: ObjectId; status: string }[]) {
      const id = r.userId.toString();
      if (id !== me && r.status === "in") met.add(id);
    }
  }
  return met;
}

export function activityDTO(a: Activity, um: UserMap, viewer?: User | null, metSet?: Set<string>): ActivityDTO {
  const ins = (a.rsvps ?? []).filter((r) => r.status === "in");
  const going = ins.reduce((n, r) => n + 1 + (r.plusOnes ?? 0), 0);
  const attendees = ins
    .slice(0, 6)
    .map((r) => um.get(r.userId.toString()))
    .filter(Boolean)
    .map((u) => userDTO(u as User));
  const organizer = um.get(a.organizerId.toString());
  let myStatus: ActivityDTO["myStatus"] = null;
  let myPlusOnes = 0;
  if (viewer) {
    const r = (a.rsvps ?? []).find((x) => x.userId.toString() === viewer._id!.toString());
    myStatus = r ? r.status : "out";
    myPlusOnes = r?.plusOnes ?? 0;
  }
  let metCount = 0;
  const metNames: string[] = [];
  if (metSet && metSet.size) {
    for (const r of ins) {
      const id = r.userId.toString();
      if (metSet.has(id)) {
        metCount++;
        const u = um.get(id);
        if (u && metNames.length < 2) metNames.push(u.name.split(" ")[0]);
      }
    }
  }
  let distance: number | undefined;
  if (viewer?.location && a.location) {
    distance = distanceKm(viewer.location.coordinates, a.location.coordinates);
  }
  return {
    id: a._id!.toString(),
    title: a.title,
    description: a.description,
    category: a.category,
    organizerId: a.organizerId.toString(),
    organizer: organizer ? userDTO(organizer) : undefined,
    venueId: a.venueId?.toString(),
    venueName: a.venueName,
    neighborhood: a.neighborhood,
    city: a.city,
    startAt: a.startAt.toISOString(),
    durationMins: a.durationMins,
    capacity: a.capacity,
    skillLevel: a.skillLevel,
    womenOnly: a.womenOnly,
    access: a.access,
    recurrence: a.recurrence,
    groupId: a.groupId?.toString(),
    coverSeed: a.coverSeed,
    cover: coverFor(a.category, a.coverSeed),
    status: a.status,
    sponsoredBy: a.sponsoredBy?.toString(),
    going,
    spotsLeft: Math.max(0, a.capacity - going),
    distanceKm: distance,
    lng: a.location?.coordinates[0],
    lat: a.location?.coordinates[1],
    myStatus,
    myPlusOnes,
    attendees,
    metCount,
    metNames,
  };
}

export function groupDTO(g: Group, um: UserMap, viewerId?: string, full = false): GroupDTO {
  // First 10 members by join time are "founding members".
  const founders = new Set(
    [...(g.members ?? [])]
      .sort((a, b) => +new Date(a.joinedAt) - +new Date(b.joinedAt))
      .slice(0, 10)
      .map((m) => m.userId.toString())
  );
  return {
    id: g._id!.toString(),
    name: g.name,
    slug: g.slug,
    description: g.description,
    category: g.category,
    neighborhood: g.neighborhood,
    city: g.city,
    coverSeed: g.coverSeed,
    cover: coverFor(g.category, g.coverSeed),
    access: g.access,
    womenOnly: g.womenOnly,
    memberCount: g.members?.length ?? 0,
    members: full
      ? (g.members ?? [])
          .map((m) => {
            const u = um.get(m.userId.toString());
            return u ? { user: userDTO(u), role: m.role, attendance: m.attendance, founding: founders.has(m.userId.toString()) } : null;
          })
          .filter(Boolean) as GroupDTO["members"]
      : undefined,
    recurringDays: g.recurringDays,
    recurringTime: g.recurringTime,
    isMember: viewerId ? (g.members ?? []).some((m) => m.userId.toString() === viewerId) : undefined,
  };
}

export function postDTO(p: Post, um: UserMap, viewerId?: string): PostDTO {
  const author = um.get(p.authorId.toString());
  return {
    id: p._id!.toString(),
    author: author ? userDTO(author) : undefined,
    authorId: p.authorId.toString(),
    kind: p.kind,
    text: p.text,
    photoSeed: p.photoSeed,
    poll: p.poll?.map((o) => ({ text: o.text, votes: o.votes.map((v) => v.toString()) })),
    checkinVenueName: p.checkinVenueName,
    neighborhood: p.neighborhood,
    likes: (p.likes ?? []).map((l) => l.toString()),
    likeCount: p.likes?.length ?? 0,
    commentCount: p.commentCount ?? 0,
    liked: viewerId ? (p.likes ?? []).some((l) => l.toString() === viewerId) : false,
    sponsoredBy: p.sponsoredBy?.toString(),
    createdAt: p.createdAt.toISOString(),
  };
}

export function vibeDTO(v: Vibe, um: UserMap): VibeDTO {
  const host = um.get(v.hostId.toString());
  return {
    id: v._id!.toString(),
    title: v.title,
    topic: v.topic,
    hostId: v.hostId.toString(),
    host: host ? userDTO(host) : undefined,
    neighborhood: v.neighborhood,
    access: v.access,
    participantCount: v.participants?.length ?? 0,
    emoji: v.emoji,
    active: v.active,
    createdAt: v.createdAt.toISOString(),
  };
}

export function recapDTO(r: Recap, um: UserMap): RecapDTO {
  const author = um.get(r.authorId.toString());
  return {
    id: r._id!.toString(),
    author: author ? userDTO(author) : undefined,
    caption: r.caption,
    photoSeed: r.photoSeed,
    activityId: r.activityId?.toString(),
    likeCount: r.likes?.length ?? 0,
    createdAt: r.createdAt.toISOString(),
  };
}
