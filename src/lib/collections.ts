import { getDb } from "./db";
import type {
  User, Activity, Group, Venue, Post, Comment, Vibe, VibeMessage, Recap,
  Chat, Message, Report, Block, Flag, ConfigDoc, AuditEntry, Business,
  Sponsorship, Notification, Offer, Redemption } from "./types";

/** Typed collection accessors. One call per request is cheap (client cached). */
export async function db() {
  const d = await getDb();
  return {
    users: d.collection<User>("users"),
    activities: d.collection<Activity>("activities"),
    groups: d.collection<Group>("groups"),
    venues: d.collection<Venue>("venues"),
    posts: d.collection<Post>("posts"),
    comments: d.collection<Comment>("comments"),
    vibes: d.collection<Vibe>("vibes"),
    vibeMessages: d.collection<VibeMessage>("vibeMessages"),
    recaps: d.collection<Recap>("recaps"),
    chats: d.collection<Chat>("chats"),
    messages: d.collection<Message>("messages"),
    reports: d.collection<Report>("reports"),
    blocks: d.collection<Block>("blocks"),
    flags: d.collection<Flag>("flags"),
    config: d.collection<ConfigDoc>("config"),
    audit: d.collection<AuditEntry>("audit"),
    businesses: d.collection<Business>("businesses"),
    sponsorships: d.collection<Sponsorship>("sponsorships"),
    offers: d.collection<Offer>("offers"),
    redemptions: d.collection<Redemption>("redemptions"),
    notifications: d.collection<Notification>("notifications"),
  };
}
