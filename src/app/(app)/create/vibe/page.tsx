"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AppHeader } from "@/components/app/AppHeader";
import { Button } from "@/components/ui/Button";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { apiPost } from "@/lib/client";

const EMOJIS = ["🔥", "👋", "🏏", "☕", "🎮", "🥾", "🎸", "📚", "🏃", "🎲", "✨", "💬"];

export default function StartVibePage() {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [selectedEmoji, setSelectedEmoji] = useState("🔥");
  const [topic, setTopic] = useState("");
  const [access, setAccess] = useState<"public" | "private">("public");
  const [loading, setLoading] = useState(false);

  const isEmpty = !title;

  const handleGoLive = async () => {
    if (isEmpty) return;
    setLoading(true);
    try {
      const res = await apiPost<{ vibe: { id: string } }>("/api/vibes", {
        title,
        emoji: selectedEmoji,
        topic: topic || undefined,
        access,
      });
      router.push("/vibes/" + res.vibe.id);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <AppHeader title="Start a vibe" />
      <div className="space-y-4 p-4">
        <div>
          <label className="mb-2 block text-sm font-semibold text-ink">Title</label>
          <input
            type="text"
            placeholder="What's on your mind?"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="w-full rounded-2xl border border-line-strong bg-surface px-4 py-3 text-ink outline-none focus:border-coral"
          />
        </div>

        <div>
          <label className="mb-2 block text-sm font-semibold text-ink">Pick a vibe</label>
          <div className="flex flex-wrap gap-2">
            {EMOJIS.map((emoji) => (
              <button
                key={emoji}
                onClick={() => setSelectedEmoji(emoji)}
                className={`text-2xl transition-transform ${
                  selectedEmoji === emoji ? "scale-125 ring-2 ring-coral rounded-lg" : ""
                }`}
              >
                {emoji}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="mb-2 block text-sm font-semibold text-ink">Topic (optional)</label>
          <input
            type="text"
            placeholder="e.g. Cricket, Coffee, Gaming"
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            className="w-full rounded-2xl border border-line-strong bg-surface px-4 py-3 text-ink outline-none focus:border-coral"
          />
        </div>

        <div>
          <label className="mb-2 block text-sm font-semibold text-ink">Access</label>
          <SegmentedControl
            value={access}
            onChange={(val) => setAccess(val as "public" | "private")}
            options={[
              { id: "public", label: "Public" },
              { id: "private", label: "Private" },
            ]}
          />
        </div>

        <Button
          block
          disabled={isEmpty || loading}
          onClick={handleGoLive}
        >
          {loading ? "Creating..." : "Go live"}
        </Button>
      </div>
    </>
  );
}
