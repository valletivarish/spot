"use client";

import { useState } from "react";
import { DEFAULT_CATEGORIES } from "@/lib/config";
import type { ActivityDTO, GroupDTO } from "@/lib/dto";
import { Button } from "@/components/ui/Button";
import { Tag } from "@/components/ui/Tag";
import { Avatar, AvatarStack } from "@/components/ui/Avatar";
import { SpotPin, SpotWordmark } from "@/components/ui/SpotPin";
import { SpotsLeft } from "@/components/ui/SpotsLeft";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { CategoryCover } from "@/components/ui/CategoryCover";
import { EmptyState } from "@/components/ui/EmptyState";
import { Skeleton } from "@/components/ui/Skeleton";
import { ActivityCard } from "@/components/ActivityCard";
import { GroupCard } from "@/components/GroupCard";
import { Moon, Sun } from "lucide-react";

const badminton = DEFAULT_CATEGORIES.find((c) => c.id === "badminton")!;
const cricket = DEFAULT_CATEGORIES.find((c) => c.id === "box-cricket")!;

const now = Date.now();
const sampleActivity: ActivityDTO = {
  id: "demo1",
  title: "Sunday Box Cricket",
  category: "box-cricket",
  organizerId: "u1",
  venueName: "Play Arena, HSR Layout",
  neighborhood: "HSR Layout",
  city: "Bengaluru",
  startAt: new Date(now + 86400000 * 2).toISOString(),
  durationMins: 90,
  capacity: 12,
  skillLevel: "casual",
  womenOnly: false,
  access: "public",
  recurrence: "weekly",
  coverSeed: "c1",
  status: "active",
  going: 9,
  spotsLeft: 3,
  distanceKm: 1.2,
  attendees: [
    { name: "Rahul", avatarSeed: "rahul" },
    { name: "Priya", avatarSeed: "priya" },
    { name: "Arjun", avatarSeed: "arjun" },
  ] as ActivityDTO["attendees"],
};

const sampleActivity2: ActivityDTO = {
  ...sampleActivity,
  id: "demo2",
  title: "Evening Badminton Doubles",
  category: "badminton",
  venueName: "Padukone Academy",
  startAt: new Date(now + 86400000).toISOString(),
  durationMins: 60,
  capacity: 4,
  skillLevel: "intermediate",
  womenOnly: true,
  recurrence: "none",
  going: 3,
  spotsLeft: 1,
  distanceKm: 0.6,
  attendees: [{ name: "Sneha", avatarSeed: "sneha" }] as ActivityDTO["attendees"],
};

const sampleGroup: GroupDTO = {
  id: "g1",
  name: "HSR Sunday Runners",
  slug: "hsr-sunday-runners",
  category: "running",
  neighborhood: "HSR Layout",
  city: "Bengaluru",
  coverSeed: "g1",
  access: "open",
  womenOnly: false,
  memberCount: 42,
  recurringDays: ["sun"],
  recurringTime: "06:30",
};

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="border-t border-line px-5 py-6">
      <h2 className="mb-4 font-display text-xs font-bold uppercase tracking-widest text-ink-faint">
        {title}
      </h2>
      {children}
    </section>
  );
}

const SWATCHES = [
  ["paper", "bg-paper"], ["surface", "bg-surface"], ["surface-2", "bg-surface-2"],
  ["coral", "bg-coral"], ["coral-soft", "bg-coral-soft"], ["green", "bg-green"],
  ["green-soft", "bg-green-soft"], ["amber", "bg-amber"], ["dusk", "bg-dusk"], ["rose", "bg-rose"],
];

export default function DesignPage() {
  const [tab, setTab] = useState<"nearby" | "following" | "latest">("nearby");
  const [dark, setDark] = useState(false);

  function toggleTheme() {
    const el = document.documentElement;
    const next = !dark;
    el.classList.toggle("dark", next);
    setDark(next);
  }

  return (
    <div className="pb-16">
      <header className="flex items-center justify-between px-5 py-5">
        <SpotWordmark />
        <button onClick={toggleTheme} className="grid size-10 place-items-center rounded-full bg-surface-2 text-ink">
          {dark ? <Sun size={18} /> : <Moon size={18} />}
        </button>
      </header>
      <div className="px-5">
        <p className="font-display text-sm font-bold text-coral">Daylight design system</p>
        <h1 className="mt-1 font-display text-3xl font-extrabold leading-tight text-ink">
          Plans, not posts.
        </h1>
        <p className="mt-1 text-ink-soft">The warm, daylight look that makes showing up feel good.</p>
      </div>

      <Section title="Color">
        <div className="grid grid-cols-5 gap-2">
          {SWATCHES.map(([name, cls]) => (
            <div key={name} className="text-center">
              <div className={`${cls} h-12 w-full rounded-xl border border-line`} />
              <span className="mt-1 block text-[10px] text-ink-soft">{name}</span>
            </div>
          ))}
        </div>
      </Section>

      <Section title="Typography">
        <h1 className="font-display text-4xl font-extrabold text-ink">Display / Bricolage</h1>
        <p className="mt-2 text-base text-ink-soft">
          Body copy is Hanken Grotesk — friendly, legible, great numerals: 3 spots left · 1.2 km · 7:00 PM.
        </p>
        <p className="mt-1 font-mono text-sm text-ink-faint">mono · OTP 123456</p>
      </Section>

      <Section title="Buttons">
        <div className="flex flex-wrap gap-2">
          <Button variant="primary">I&apos;m in</Button>
          <Button variant="green">Join</Button>
          <Button variant="secondary">Details</Button>
          <Button variant="ghost">Skip</Button>
          <Button variant="danger">Leave</Button>
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <Button size="sm">Small</Button>
          <Button size="md">Medium</Button>
          <Button size="lg">Large</Button>
        </div>
        <div className="mt-3">
          <Button block size="lg" variant="primary">Create a Spot</Button>
        </div>
      </Section>

      <Section title="Tags">
        <div className="flex flex-wrap gap-2">
          <Tag>default</Tag>
          <Tag tone="coral">women only</Tag>
          <Tag tone="green">casual</Tag>
          <Tag tone="amber">Promoted</Tag>
          <Tag tone="dusk">weekly</Tag>
          <Tag tone="ink">verified</Tag>
        </div>
      </Section>

      <Section title="Avatars & brand">
        <div className="flex items-center gap-4">
          <Avatar name="Rahul Kumar" size={48} verified />
          <Avatar name="Priya Singh" size={40} />
          <AvatarStack people={[{ name: "A" }, { name: "B" }, { name: "C" }, { name: "D" }, { name: "E" }]} />
          <SpotPin size={40} />
        </div>
      </Section>

      <Section title="Spots left">
        <div className="space-y-2">
          <SpotsLeft capacity={4} going={1} />
          <SpotsLeft capacity={4} going={3} />
          <SpotsLeft capacity={4} going={4} />
          <SpotsLeft capacity={30} going={22} />
        </div>
      </Section>

      <Section title="Segmented control">
        <SegmentedControl
          options={[
            { id: "nearby", label: "Nearby" },
            { id: "following", label: "Following" },
            { id: "latest", label: "Latest" },
          ]}
          value={tab}
          onChange={setTab}
        />
      </Section>

      <Section title="Category covers">
        <div className="grid grid-cols-3 gap-2">
          {DEFAULT_CATEGORIES.slice(0, 6).map((c) => (
            <CategoryCover key={c.id} color={c.color} emoji={c.emoji} label={c.label} className="h-20" />
          ))}
        </div>
      </Section>

      <Section title="Activity cards (ticket stub)">
        <div className="space-y-3">
          <ActivityCard activity={sampleActivity} category={cricket} />
          <ActivityCard activity={sampleActivity2} category={badminton} />
        </div>
      </Section>

      <Section title="Group card">
        <GroupCard group={sampleGroup} />
      </Section>

      <Section title="Empty state">
        <EmptyState
          title="Quiet around here… for now"
          hint="Be the one who starts something this weekend."
          action={<Button>Create a Spot</Button>}
        />
      </Section>

      <Section title="Skeletons">
        <div className="space-y-2">
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-4 w-2/3" />
        </div>
      </Section>
    </div>
  );
}
