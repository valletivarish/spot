"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import useSWR from "swr";
import { fetcher } from "@/lib/client";
import { useApp } from "@/components/app/AppContext";
import { Button } from "@/components/ui/Button";
import { ShareSheet } from "@/components/ShareSheet";
import { CategoryIcon } from "@/components/ui/CategoryIcon";
import { SpotPin } from "@/components/ui/SpotPin";
import { DEFAULT_CATEGORIES } from "@/lib/config";
import { ArrowLeft, Flame, Users, Trophy, MapPin, CalendarCheck, Share2 } from "lucide-react";

const catOf = (id: string) => DEFAULT_CATEGORIES.find((c) => c.id === id);

interface WrappedData {
  name: string;
  attended: number;
  hosted: number;
  streak: number;
  peopleMet: number;
  groups: number;
  topCategory: string;
  topVenue: string;
}

export default function WrappedPage() {
  const router = useRouter();
  const { user } = useApp();
  const [shareOpen, setShareOpen] = useState(false);
  const [clientReady, setClientReady] = useState(false);

  useEffect(() => {
    setClientReady(true);
  }, []);

  const { data: wrappedData, isLoading } = useSWR<WrappedData>(
    user ? "/api/me/wrapped" : null,
    fetcher
  );

  if (!clientReady) return null;
  if (!user) return null;
  if (isLoading) {
    return (
      <div className="flex h-screen items-center justify-center bg-paper">
        <div className="flex flex-col items-center gap-3">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-coral border-t-transparent" />
          <p className="text-sm text-ink-soft">Loading your Wrapped...</p>
        </div>
      </div>
    );
  }

  if (!wrappedData) {
    return (
      <div className="flex h-screen items-center justify-center bg-paper px-4">
        <div className="text-center">
          <p className="text-ink-soft mb-4">Unable to load your Wrapped</p>
          <Button onClick={() => router.back()} variant="secondary">
            Go Back
          </Button>
        </div>
      </div>
    );
  }

  const topCat = catOf(wrappedData.topCategory);
  const catColor = topCat?.color || "#FF6B6B"; // coral fallback

  const shareMessage = `My Spot Wrapped: ${wrappedData.attended} activities, ${wrappedData.peopleMet} people met, ${wrappedData.streak}-week streak. Find your people on Spot.`;
  const shareUrl = typeof window !== "undefined" ? window.location.origin : "";

  return (
    <div className="bg-paper pb-12">
      {/* Fixed Header with Back Arrow */}
      <div className="fixed top-0 left-0 right-0 z-40 flex items-center gap-3 px-4 py-3 bg-paper max-w-[480px] mx-auto">
        <button
          onClick={() => router.back()}
          className="flex items-center justify-center w-8 h-8 rounded-full bg-surface text-ink hover:bg-surface-2 transition-colors"
          aria-label="Go back"
        >
          <ArrowLeft size={18} />
        </button>
        <h1 className="text-lg font-display font-bold text-ink">Wrapped</h1>
      </div>

      {/* Intro Panel */}
      <div className="mt-12 mx-4 mb-4 rounded-3xl text-white p-8 min-h-[60vh] flex flex-col items-center justify-center text-center"
        style={{
          background: "linear-gradient(135deg, #FF6B6B 0%, #FF8E72 100%)",
        }}>
        <div className="mb-4">
          <SpotPin size={48} />
        </div>
        <h2 className="font-display text-2xl font-bold mb-3">Your Spot Wrapped</h2>
        <p className="text-lg opacity-95">{wrappedData.name}</p>
      </div>

      {/* "You showed up X times" Panel */}
      <div className="mx-4 mb-4 rounded-3xl text-white p-8 min-h-[60vh] flex flex-col items-center justify-center text-center"
        style={{
          background: "linear-gradient(135deg, #4CAF50 0%, #66BB6A 100%)",
        }}>
        <CalendarCheck size={56} className="mb-6" />
        <p className="text-base opacity-90 mb-2">You showed up</p>
        <p className="font-display text-7xl font-black">{wrappedData.attended}</p>
        <p className="text-lg opacity-90 mt-3">times</p>
      </div>

      {/* "Met X new people" Panel */}
      <div className="mx-4 mb-4 rounded-3xl text-white p-8 min-h-[60vh] flex flex-col items-center justify-center text-center"
        style={{
          background: "linear-gradient(135deg, #2196F3 0%, #42A5F5 100%)",
        }}>
        <Users size={56} className="mb-6" />
        <p className="text-base opacity-90 mb-2">Met</p>
        <p className="font-display text-7xl font-black">{wrappedData.peopleMet}</p>
        <p className="text-lg opacity-90 mt-3">new people</p>
      </div>

      {/* "Longest streak" Panel */}
      <div className="mx-4 mb-4 rounded-3xl text-white p-8 min-h-[60vh] flex flex-col items-center justify-center text-center"
        style={{
          background: "linear-gradient(135deg, #FF9800 0%, #FFB74D 100%)",
        }}>
        <Flame size={56} className="mb-6" />
        <p className="text-base opacity-90 mb-2">Longest streak</p>
        <p className="font-display text-7xl font-black">{wrappedData.streak}</p>
        <p className="text-lg opacity-90 mt-3">weeks</p>
      </div>

      {/* "Your sport" Panel */}
      <div className="mx-4 mb-4 rounded-3xl text-white p-8 min-h-[60vh] flex flex-col items-center justify-center text-center"
        style={{
          background: `linear-gradient(135deg, ${catColor} 0%, ${catColor}dd 100%)`,
        }}>
        <div className="mb-6 p-4 rounded-full bg-white/20">
          <CategoryIcon id={wrappedData.topCategory} size={48} />
        </div>
        <p className="text-base opacity-90 mb-2">Your sport</p>
        <p className="font-display text-4xl font-bold">{topCat?.label || wrappedData.topCategory}</p>
      </div>

      {/* "Your spot" Panel */}
      <div className="mx-4 mb-4 rounded-3xl text-white p-8 min-h-[60vh] flex flex-col items-center justify-center text-center"
        style={{
          background: "linear-gradient(135deg, #9C27B0 0%, #BA68C8 100%)",
        }}>
        <MapPin size={56} className="mb-6" />
        <p className="text-base opacity-90 mb-2">Your spot</p>
        <p className="font-display text-3xl font-bold line-clamp-3">{wrappedData.topVenue}</p>
      </div>

      {/* "Hosted + Communities" Panel */}
      <div className="mx-4 mb-4 rounded-3xl text-white p-8 min-h-[60vh] flex flex-col items-center justify-center text-center"
        style={{
          background: "linear-gradient(135deg, #E91E63 0%, #F06292 100%)",
        }}>
        <Trophy size={56} className="mb-6" />
        <div className="space-y-4">
          <div>
            <p className="text-base opacity-90 mb-1">Hosted</p>
            <p className="font-display text-6xl font-black">{wrappedData.hosted}</p>
          </div>
          <div className="h-px bg-white/30" />
          <div>
            <p className="text-base opacity-90 mb-1">Communities</p>
            <p className="font-display text-6xl font-black">{wrappedData.groups}</p>
          </div>
        </div>
      </div>

      {/* Share Panel */}
      <div className="mx-4 mb-4 rounded-3xl text-white p-8 min-h-[60vh] flex flex-col items-center justify-center text-center"
        style={{
          background: "linear-gradient(135deg, #00BCD4 0%, #4DD0E1 100%)",
        }}>
        <Share2 size={56} className="mb-6" />
        <p className="text-lg font-display font-bold mb-6">Share your Wrapped</p>
        <Button
          onClick={() => setShareOpen(true)}
          variant="primary"
          size="md"
          className="mt-4"
        >
          <Share2 size={18} />
          Share with friends
        </Button>
      </div>

      <ShareSheet
        open={shareOpen}
        onClose={() => setShareOpen(false)}
        title="My Spot Wrapped"
        message={shareMessage}
        url={shareUrl}
      />
    </div>
  );
}
