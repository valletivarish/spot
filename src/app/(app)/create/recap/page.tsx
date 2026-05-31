"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import useSWR from "swr";
import { Camera, RotateCcw } from "lucide-react";
import { AppHeader } from "@/components/app/AppHeader";
import { Button } from "@/components/ui/Button";
import { avatarGradient } from "@/lib/utils";
import { fetcher, apiPost } from "@/lib/client";

interface Activity {
  id: string;
  title: string;
}

export default function ShareRecapPage() {
  const router = useRouter();
  const [caption, setCaption] = useState("");
  const [photoSeed, setPhotoSeed] = useState("recap-" + Date.now());
  const [selectedActivityId, setSelectedActivityId] = useState("");
  const [loading, setLoading] = useState(false);

  const { data: activitiesData } = useSWR<{ activities: Activity[] }>("/api/activities?time=any", fetcher);
  const activities = activitiesData?.activities ?? [];

  const g = avatarGradient(photoSeed);

  const handleShare = async () => {
    setLoading(true);
    try {
      await apiPost("/api/recaps", {
        caption: caption || undefined,
        activityId: selectedActivityId || undefined,
        photoSeed,
      });
      router.push("/");
      router.refresh();
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <AppHeader title="Share a recap" />
      <div className="space-y-4 p-4">
        <div>
          <label className="mb-2 block text-sm font-semibold text-ink">Photo</label>
          <div
            className="relative h-48 rounded-2xl border border-line"
            style={{ background: g.css }}
          >
            <div className="absolute inset-0 flex items-center justify-center">
              <Camera size={32} className="text-white opacity-70" />
            </div>
          </div>
          <button
            onClick={() => setPhotoSeed("recap-" + Date.now() + Math.random())}
            className="mt-2 inline-flex items-center gap-2 text-sm font-medium text-coral"
          >
            <RotateCcw size={16} />
            Shuffle
          </button>
        </div>

        <div>
          <label className="mb-2 block text-sm font-semibold text-ink">Caption</label>
          <textarea
            placeholder="What happened?"
            value={caption}
            onChange={(e) => setCaption(e.target.value)}
            className="w-full rounded-2xl border border-line-strong bg-surface px-4 py-3 text-ink outline-none focus:border-coral"
            rows={3}
          />
        </div>

        {activities.length > 0 && (
          <div>
            <label className="mb-2 block text-sm font-semibold text-ink">Activity (optional)</label>
            <div className="space-y-2">
              {activities.slice(0, 5).map((act) => (
                <button
                  key={act.id}
                  onClick={() =>
                    setSelectedActivityId(selectedActivityId === act.id ? "" : act.id)
                  }
                  className={`block w-full rounded-2xl border px-3 py-2 text-left transition-colors ${
                    selectedActivityId === act.id
                      ? "border-coral bg-coral-soft text-coral-ink"
                      : "border-line-strong bg-surface text-ink hover:bg-surface-2"
                  }`}
                >
                  {act.title}
                </button>
              ))}
            </div>
          </div>
        )}

        <Button
          block
          disabled={loading}
          onClick={handleShare}
        >
          {loading ? "Sharing..." : "Share recap"}
        </Button>
      </div>
    </>
  );
}
