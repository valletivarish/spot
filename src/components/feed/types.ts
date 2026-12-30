import type { Talk } from "@/lib/adda";

export type Person = { id: string; name: string; photo: string };
export type Poll = { options: string[]; counts: number[]; total: number; myVote: number | null };
export type Post = {
  id: string;
  kind: string;
  text: string;
  moment: string | null;
  image: string | null;
  poll: Poll | null;
  venue: string | null;
  neighborhood: string;
  author: Person;
  likeCount: number;
  likedByMe: boolean;
  likers: string[];
  commentCount: number;
  ago: string;
  audience?: string | null;
  talk?: Talk | null;
};
export type StoryPost = { id: string; text: string; moment: string | null; image: string | null; ago: string };
export type Story = Person & { mine: boolean; posts: StoryPost[] };
export type Comment = { id: string; text: string; createdAt: string; author: Person; canDelete?: boolean };

export const first = (name: string) => name.split(" ")[0];
