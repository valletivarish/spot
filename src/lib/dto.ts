/**
 * Client-facing serialized shapes (string ids, ISO date strings).
 * These are what API routes return and client components consume.
 */

export interface UserDTO {
  id: string;
  name: string;
  username: string;
  bio?: string;
  gender?: string;
  avatarSeed: string;
  neighborhood?: string;
  city?: string;
  interests: string[];
  skills: { category: string; level: string }[];
  verification: string;
  attended: number;
  organized: number;
  noShows?: number;
  hostRating: number;
  ratingCount: number;
  badges: string[];
  streak: number;
  roles: string[];
  mode?: string;
  profileComplete: number;
  following?: number;
  followers?: number;
  isFollowing?: boolean;
}

export interface VenueDTO {
  id: string;
  name: string;
  type: string;
  address: string;
  neighborhood: string;
  city: string;
  photoSeed: string;
}

export interface ActivityDTO {
  id: string;
  title: string;
  description?: string;
  category: string;
  organizerId: string;
  organizer?: UserDTO;
  venueId?: string;
  venueName?: string;
  neighborhood: string;
  city: string;
  startAt: string;
  durationMins: number;
  capacity: number;
  skillLevel?: string;
  womenOnly: boolean;
  access: string;
  recurrence: string;
  groupId?: string;
  coverSeed: string;
  cover: string;
  status: string;
  sponsoredBy?: string;
  // enriched
  going: number;
  spotsLeft: number;
  distanceKm?: number;
  lng?: number;
  lat?: number;
  myStatus?: "in" | "waitlist" | "out" | null;
  myPlusOnes?: number;
  attendees?: UserDTO[];
  metCount?: number; // attendees the viewer has played with before
  metNames?: string[];
}

export interface GroupDTO {
  id: string;
  name: string;
  slug: string;
  description?: string;
  category: string;
  neighborhood: string;
  city: string;
  coverSeed: string;
  cover: string;
  access: string;
  womenOnly: boolean;
  memberCount: number;
  members?: { user: UserDTO; role: string; attendance: number; founding?: boolean }[];
  recurringDays?: string[];
  recurringTime?: string;
  isMember?: boolean;
}

export interface PostDTO {
  id: string;
  author?: UserDTO;
  authorId: string;
  kind: "text" | "photo" | "poll" | "checkin";
  text?: string;
  photoSeed?: string;
  poll?: { text: string; votes: string[] }[];
  checkinVenueName?: string;
  neighborhood: string;
  likes: string[];
  likeCount: number;
  commentCount: number;
  liked?: boolean;
  sponsoredBy?: string;
  createdAt: string;
}

export interface VibeDTO {
  id: string;
  title: string;
  topic?: string;
  hostId: string;
  host?: UserDTO;
  neighborhood: string;
  access: string;
  participantCount: number;
  emoji?: string;
  active: boolean;
  createdAt: string;
}

export interface RecapDTO {
  id: string;
  author?: UserDTO;
  caption?: string;
  photoSeed: string;
  activityId?: string;
  likeCount: number;
  createdAt: string;
}

export interface ChatDTO {
  id: string;
  kind: string;
  title?: string;
  lastMessageAt?: string;
  lastMessage?: string;
  unread?: number;
}

export interface MessageDTO {
  id: string;
  chatId: string;
  author?: UserDTO;
  authorId: string;
  text: string;
  createdAt: string;
}
