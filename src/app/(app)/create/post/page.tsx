"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import useSWR from "swr";
import { Plus, X } from "lucide-react";
import { AppHeader } from "@/components/app/AppHeader";
import { Button } from "@/components/ui/Button";
import { avatarGradient, cn } from "@/lib/utils";
import { fetcher, apiPost } from "@/lib/client";

interface Venue {
  id: string;
  name: string;
  type: string;
  neighborhood: string;
}

export default function NewPostPage() {
  const router = useRouter();
  const [text, setText] = useState("");
  const [pollOptions, setPollOptions] = useState<string[]>([]);
  const [checkinVenueName, setCheckinVenueName] = useState("");
  const [photoSeed, setPhotoSeed] = useState("");
  const [showPoll, setShowPoll] = useState(false);
  const [showCheckin, setShowCheckin] = useState(false);
  const [showPhoto, setShowPhoto] = useState(false);
  const [loading, setLoading] = useState(false);

  const { data: venuesData } = useSWR<{ venues: Venue[] }>("/api/venues", fetcher);
  const venues = venuesData?.venues ?? [];

  const isEmpty = !text && !photoSeed && pollOptions.filter((p) => p.trim()).length === 0;

  const handlePost = async () => {
    if (isEmpty) return;
    setLoading(true);
    try {
      const filledPollOptions = pollOptions.filter((p) => p.trim());
      await apiPost("/api/posts", {
        kind: pollOptions.length > 0 ? "poll" : photoSeed ? "photo" : checkinVenueName ? "checkin" : "text",
        text,
        poll: filledPollOptions.length > 0 ? filledPollOptions : undefined,
        checkinVenueName: checkinVenueName || undefined,
        photoSeed: photoSeed || undefined,
      });
      router.push("/");
      router.refresh();
    } finally {
      setLoading(false);
    }
  };

  const addPollOption = () => setPollOptions([...pollOptions, ""]);
  const removePollOption = (i: number) => setPollOptions(pollOptions.filter((_, idx) => idx !== i));
  const updatePollOption = (i: number, val: string) => {
    const updated = [...pollOptions];
    updated[i] = val;
    setPollOptions(updated);
  };

  const shufflePhoto = () => setPhotoSeed("photo-" + Date.now() + Math.random());

  const g = photoSeed ? avatarGradient(photoSeed) : null;

  return (
    <>
      <AppHeader title="New post" />
      <div className="space-y-4 p-4">
        <textarea
          placeholder="Share what's happening nearby…"
          value={text}
          onChange={(e) => setText(e.target.value)}
          className="w-full rounded-2xl border border-line-strong bg-surface px-4 py-3 text-ink outline-none focus:border-coral"
          rows={4}
        />

        {/* Poll section */}
        <div className="space-y-2">
          <label className="flex cursor-pointer items-center gap-2">
            <input
              type="checkbox"
              checked={showPoll}
              onChange={(e) => setShowPoll(e.target.checked)}
              className="cursor-pointer"
            />
            <span className="text-sm font-medium text-ink">Add poll</span>
          </label>
          {showPoll && (
            <div className="space-y-2">
              {pollOptions.map((opt, i) => (
                <div key={i} className="flex gap-2">
                  <input
                    type="text"
                    placeholder={`Option ${i + 1}`}
                    value={opt}
                    onChange={(e) => updatePollOption(i, e.target.value)}
                    className="flex-1 rounded-2xl border border-line-strong bg-surface px-4 py-3 text-ink outline-none focus:border-coral"
                  />
                  <button
                    onClick={() => removePollOption(i)}
                    className="grid size-11 place-items-center rounded-full bg-surface-2 text-ink-soft hover:text-ink"
                  >
                    <X size={18} />
                  </button>
                </div>
              ))}
              <button
                onClick={addPollOption}
                className="flex items-center gap-2 text-sm font-medium text-coral"
              >
                <Plus size={16} />
                Add option
              </button>
            </div>
          )}
        </div>

        {/* Checkin section */}
        <div className="space-y-2">
          <label className="flex cursor-pointer items-center gap-2">
            <input
              type="checkbox"
              checked={showCheckin}
              onChange={(e) => setShowCheckin(e.target.checked)}
              className="cursor-pointer"
            />
            <span className="text-sm font-medium text-ink">Check in</span>
          </label>
          {showCheckin && (
            <select
              value={checkinVenueName}
              onChange={(e) => setCheckinVenueName(e.target.value)}
              className="w-full rounded-2xl border border-line-strong bg-surface px-4 py-3 text-ink outline-none focus:border-coral"
            >
              <option value="">Select a venue</option>
              {venues.map((v) => (
                <option key={v.id} value={v.name}>
                  {v.name} • {v.type}
                </option>
              ))}
            </select>
          )}
        </div>

        {/* Photo section */}
        <div className="space-y-2">
          <label className="flex cursor-pointer items-center gap-2">
            <input
              type="checkbox"
              checked={showPhoto}
              onChange={(e) => {
                setShowPhoto(e.target.checked);
                if (e.target.checked && !photoSeed) {
                  shufflePhoto();
                }
              }}
              className="cursor-pointer"
            />
            <span className="text-sm font-medium text-ink">Photo</span>
          </label>
          {showPhoto && photoSeed && (
            <div className="space-y-2">
              <div
                className="h-32 rounded-2xl border border-line"
                style={{ background: g?.css }}
              />
              <button
                onClick={shufflePhoto}
                className="text-sm font-medium text-coral"
              >
                Shuffle
              </button>
            </div>
          )}
        </div>

        <Button
          block
          disabled={isEmpty || loading}
          onClick={handlePost}
        >
          {loading ? "Posting..." : "Post"}
        </Button>
      </div>
    </>
  );
}
