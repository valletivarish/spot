"use client";

import Link from "next/link";
import { MapPin, PenLine, Flame, Users, Camera, ChevronRight } from "lucide-react";
import { AppHeader } from "@/components/app/AppHeader";
import { cn } from "@/lib/utils";

const options = [
  {
    href: "/create/spot",
    icon: MapPin,
    title: "Spot",
    hint: "Plan a real-world activity",
    bgColor: "bg-coral-soft",
  },
  {
    href: "/create/post",
    icon: PenLine,
    title: "Post",
    hint: "Share something local",
    bgColor: "bg-amber-soft",
  },
  {
    href: "/create/vibe",
    icon: Flame,
    title: "Vibe",
    hint: "Start a live room",
    bgColor: "bg-orange-soft",
  },
  {
    href: "/create/group",
    icon: Users,
    title: "Group",
    hint: "Build a community",
    bgColor: "bg-green-soft",
  },
  {
    href: "/create/recap",
    icon: Camera,
    title: "Recap",
    hint: "Share a moment",
    bgColor: "bg-blue-soft",
  },
];

export default function CreatePage() {
  return (
    <>
      <AppHeader title="Create" />
      <div className="space-y-3 p-4">
        {options.map((opt) => {
          const Icon = opt.icon;
          return (
            <Link
              key={opt.href}
              href={opt.href}
              className="flex items-center gap-3 rounded-2xl border border-line bg-surface p-4 transition-colors hover:bg-surface-2"
            >
              <div className={cn("flex size-14 items-center justify-center rounded-xl", opt.bgColor)}>
                <Icon size={24} className="text-ink" />
              </div>
              <div className="flex-1">
                <p className="font-display font-bold text-ink">{opt.title}</p>
                <p className="text-xs text-ink-soft">{opt.hint}</p>
              </div>
              <ChevronRight size={20} className="text-ink-faint" />
            </Link>
          );
        })}
      </div>
    </>
  );
}
