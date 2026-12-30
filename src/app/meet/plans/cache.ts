import type { Radius } from "@/lib/geo";
// Last Plans and Groups lists, kept for the session so going back to Plans renders at once
// (then refreshes), and a plan's detail can show its title and photo before its own fetch lands.
export type Plan = {
  id: string;
  title: string;
  category: string;
  categoryId: string;
  neighborhood: string;
  city: string;
  venue: string;
  startAt: string;
  durationMins: number;
  going: number;
  capacity: number;
  spotsLeft: number;
  womenOnly: boolean;
  recurring: boolean;
  lat: number | null;
  lng: number | null;
  cover: string;
  faces: string[];
  friendsGoing: string | null; // "Meera + 2 friends going"
  imIn: boolean;
  km: number | null;
  near: boolean;
};

export type Group = {
  id: string;
  name: string;
  category: string;
  neighborhood: string;
  memberCount: number;
  joined: boolean;
  womenOnly: boolean;
  cover: string;
  faces: string[];
  recurringDays: string[];
  recurringTime: string;
  next: { id: string; startAt: string; durationMins: number; going: number } | null;
  km: number | null; // to where it meets
  why: string | null; // why it's suggested: friends in it, your interest, or how close it is
  friendsIn: number;
};

export type You = { city: string; place: string; lat: number | null; lng: number | null; located: boolean; radius: Radius };

export const plansCache: { plans: Plan[] | null; groups: Group[] | null; weekCount: number | null; you: You | null } = {
  plans: null,
  groups: null,
  weekCount: null,
  you: null,
};
