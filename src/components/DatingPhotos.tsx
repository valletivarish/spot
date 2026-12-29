"use client";

import { useEffect, useRef, useState } from "react";
import { Plus, Star, X } from "lucide-react";
import { PhotoCrop } from "./PhotoCrop";
import { uploadPhoto, type Photos } from "./PhotoEdit";
import { haptic } from "@/lib/haptics";

const MAX = 6;

/** Up to six Dating photos: add, remove, and pick which one leads. Used when joining and on the Dating profile. */
export function DatingPhotos({ onCount, onFirst }: { onCount: (n: number) => void; onFirst?: (url: string | null) => void }) {
  const [list, setList] = useState<Photos["dating"] | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [err, setErr] = useState("");
  const input = useRef<HTMLInputElement>(null);

  function show(p: Photos, first = true) {
    setList(p.dating);
    onCount(p.dating.length);
    if (first) onFirst?.(p.dating[0]?.url ?? null);
  }
  useEffect(() => {
    fetch("/api/me/photos")
      .then((r) => r.json())
      .then((p: Photos) => p.dating && show(p, false))
      .catch(() => setErr("Couldn't load your photos."));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once, on open
  }, []);

  const changing = useRef(false);
  async function change(id: string, method: "PATCH" | "DELETE") {
    if (changing.current) return;
    changing.current = true;
    haptic("tick");
    setErr("");
    const r = await fetch(`/api/me/photos/${id}`, { method }).catch(() => null);
    const d = await r?.json().catch(() => null);
    changing.current = false;
    if (!r?.ok) return setErr(d?.error ?? "That didn't work. Try again.");
    show(d);
  }

  return (
    <div>
      <div className="grid grid-cols-3 gap-2">
        {(list ?? []).map((p, i) => (
          <div key={p.id} className="relative aspect-[4/5] overflow-hidden rounded-2xl bg-surface-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={p.url} alt={`Your photo ${i + 1}`} className="size-full object-cover" />
            <button type="button" onClick={() => change(p.id, "DELETE")} aria-label={`Remove photo ${i + 1}`} className="press absolute right-1 top-1 grid size-8 place-items-center rounded-full bg-black/55 text-white">
              <X size={15} />
            </button>
            {i === 0 ? (
              <span className="absolute bottom-1.5 left-1.5 rounded-full bg-black/55 px-2 py-0.5 text-[12px] font-semibold text-white">On your card</span>
            ) : (
              <button type="button" onClick={() => change(p.id, "PATCH")} aria-label={`Put photo ${i + 1} on your card`} className="press absolute bottom-1 left-1 grid size-8 place-items-center rounded-full bg-black/55 text-white">
                <Star size={14} />
              </button>
            )}
          </div>
        ))}
        {list && list.length < MAX && (
          <button type="button" onClick={() => input.current?.click()} className="press grid aspect-[4/5] place-items-center rounded-2xl border-2 border-dashed border-line-strong text-ink-soft">
            <span className="flex flex-col items-center gap-1 text-[12.5px] font-semibold"><Plus size={20} /> Add photo</span>
          </button>
        )}
      </div>
      {err && <p role="alert" className="mt-2 text-[13px] font-semibold text-rose">{err}</p>}
      <input
        ref={input}
        type="file"
        accept="image/*"
        aria-label="Choose a Dating photo"
        className="hidden"
        onChange={(e) => {
          setErr("");
          setFile(e.target.files?.[0] ?? null);
          e.target.value = "";
        }}
      />
      {file && (
        <PhotoCrop
          file={file}
          shape="card"
          onClose={() => setFile(null)}
          onDone={(jpeg) =>
            uploadPhoto("dating", jpeg, (p) => {
              setFile(null);
              show(p);
            })
          }
        />
      )}
    </div>
  );
}
