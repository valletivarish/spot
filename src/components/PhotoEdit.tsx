"use client";

import { useRef, useState } from "react";
import { Camera } from "lucide-react";
import { PhotoCrop } from "./PhotoCrop";
import { haptic } from "@/lib/haptics";

export type Photos = { profile: string | null; dating: { id: string; url: string }[] };

/** Saves a cropped photo. Returns what to say if it didn't work. */
export async function uploadPhoto(kind: "profile" | "dating", image: string, onSaved: (p: Photos) => void): Promise<string | null> {
  const r = await fetch("/api/me/photos", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ kind, image }) }).catch(() => null);
  const d = await r?.json().catch(() => null);
  if (!r?.ok) {
    haptic("warning");
    return d?.error ?? "Couldn't upload. Try again.";
  }
  haptic("success");
  onSaved(d);
  return null;
}

/** Your round photo with a camera on it: tap, pick, position, done. */
export function PhotoEdit({ photo, name, hasPhoto = !!photo, onChange }: { photo: string; name: string; hasPhoto?: boolean; onChange: (p: Photos) => void }) {
  const input = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  return (
    <>
      <button type="button" onClick={() => input.current?.click()} aria-label={hasPhoto ? "Change your photo" : "Add your photo"} className="press relative size-24 shrink-0 rounded-full">
        {photo ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={photo} alt={name || "You"} className="size-24 rounded-full object-cover ring-4 ring-bg" style={{ boxShadow: "var(--shadow-pop)" }} />
        ) : (
          <span className="block size-24 rounded-full border-2 border-dashed border-line-strong bg-surface" />
        )}
        <span className="absolute -bottom-0.5 -right-0.5 grid size-9 place-items-center rounded-full bg-ink text-bg ring-4 ring-bg"><Camera size={16} /></span>
      </button>
      <input
        ref={input}
        type="file"
        accept="image/*"
        aria-label="Choose a photo"
        className="hidden"
        onChange={(e) => {
          setFile(e.target.files?.[0] ?? null);
          e.target.value = "";
        }}
      />
      {file && (
        <PhotoCrop
          file={file}
          shape="round"
          onClose={() => setFile(null)}
          onDone={(jpeg) =>
            uploadPhoto("profile", jpeg, (p) => {
              setFile(null);
              onChange(p);
            })
          }
        />
      )}
    </>
  );
}
