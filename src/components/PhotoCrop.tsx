"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Loader2 } from "lucide-react";
import { MAX_ZOOM, clampView, cropRect, shownSize, type Size, type View } from "@/lib/crop";

const OUT = 1080; // long edge of the saved photo

/**
 * Move and zoom a picked photo inside its frame, then hand back a JPEG. Drag to move, pinch or use the
 * slider to zoom. `onDone` returns an error to show, or null when it's saved.
 */
export function PhotoCrop({ file, shape, onDone, onClose }: { file: File; shape: "round" | "card"; onDone: (jpeg: string) => Promise<string | null>; onClose: () => void }) {
  const frame: Size = shape === "round" ? { w: 280, h: 280 } : { w: 264, h: 330 };
  const [img, setImg] = useState<{ el: HTMLImageElement; w: number; h: number } | null>(null);
  const [view, setView] = useState<View>({ zoom: 1, x: 0, y: 0 });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const fingers = useRef(new Map<number, { x: number; y: number }>());

  useEffect(() => {
    const url = URL.createObjectURL(file);
    const el = new Image();
    el.onload = () => setImg({ el, w: el.naturalWidth, h: el.naturalHeight });
    el.onerror = () => setErr("That photo couldn't be read. Try another one.");
    el.src = url;
    return () => {
      el.onload = el.onerror = null; // a load we cancelled isn't a bad photo
      URL.revokeObjectURL(url);
    };
  }, [file]);

  useEffect(() => {
    const esc = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", esc);
    return () => document.removeEventListener("keydown", esc);
  }, [onClose]);

  const change = (f: (v: View) => View) => img && setView((v) => clampView(img, frame, f(v)));
  const gap = () => {
    const [a, b] = [...fingers.current.values()];
    return b ? Math.hypot(a.x - b.x, a.y - b.y) : 0;
  };

  function move(e: React.PointerEvent) {
    const was = fingers.current.get(e.pointerId);
    if (!was) return;
    const before = gap();
    fingers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const n = fingers.current.size;
    const ratio = before ? gap() / before : 1;
    const dx = (e.clientX - was.x) / n;
    const dy = (e.clientY - was.y) / n;
    change((v) => ({ zoom: v.zoom * ratio, x: v.x + dx, y: v.y + dy }));
  }
  const lift = (e: React.PointerEvent) => fingers.current.delete(e.pointerId);

  async function use() {
    if (!img) return;
    setBusy(true);
    setErr("");
    const r = cropRect(img, frame, view);
    const h = Math.min(OUT, Math.max(400, Math.round(r.h)));
    const c = document.createElement("canvas");
    c.height = h;
    c.width = Math.round((h * frame.w) / frame.h);
    c.getContext("2d")?.drawImage(img.el, r.x, r.y, r.w, r.h, 0, 0, c.width, c.height);
    const problem = await onDone(c.toDataURL("image/jpeg", 0.85)).catch(() => "Couldn't upload. Try again.");
    setBusy(false);
    if (problem) setErr(problem);
  }

  const shown = img && shownSize(img, frame, view.zoom);
  return createPortal(
    <div role="dialog" aria-modal="true" aria-label="Position your photo" className="fixed inset-0 z-[90] flex flex-col items-center justify-center bg-black px-6 text-white">
      <p className="relative z-10 mb-5 text-[15px] font-semibold">Move and zoom</p>
      <div
        className="relative touch-none cursor-move select-none"
        style={{ width: frame.w, height: frame.h }}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          fingers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
        }}
        onPointerMove={move}
        onPointerUp={lift}
        onPointerCancel={lift}
        onWheel={(e) => change((v) => ({ ...v, zoom: v.zoom * (e.deltaY < 0 ? 1.08 : 0.92) }))}
      >
        {img && shown ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={img.el.src} alt="" draggable={false} className="pointer-events-none absolute left-1/2 top-1/2 max-w-none" style={{ width: shown.w, height: shown.h, transform: `translate(calc(-50% + ${view.x}px), calc(-50% + ${view.y}px))` }} />
        ) : (
          !err && <Loader2 className="absolute inset-0 m-auto animate-spin" />
        )}
        <span aria-hidden className={`pointer-events-none absolute inset-0 ring-2 ring-white/90 ${shape === "round" ? "rounded-full" : "rounded-[28px]"}`} style={{ boxShadow: "0 0 0 100vmax rgba(0,0,0,.62)" }} />
      </div>
      <input
        type="range"
        aria-label="Zoom"
        min={1}
        max={MAX_ZOOM}
        step={0.01}
        value={view.zoom}
        onChange={(e) => change((v) => ({ ...v, zoom: Number(e.target.value) }))}
        className="relative z-10 mt-7 w-64 accent-white"
      />
      {err && <p role="alert" className="relative z-10 mt-3 text-center text-[13.5px] font-semibold text-[#ffb4c4]">{err}</p>}
      <div className="relative z-10 mt-6 flex w-full max-w-xs gap-3">
        <button onClick={onClose} className="press h-12 flex-1 rounded-full bg-white/15 text-[15px] font-semibold">Cancel</button>
        <button onClick={use} disabled={!img || busy} className="press flex h-12 flex-1 items-center justify-center gap-2 rounded-full bg-white text-[15px] font-semibold text-black disabled:opacity-50">
          {busy && <Loader2 size={16} className="animate-spin" />} {busy ? "Saving" : "Use photo"}
        </button>
      </div>
    </div>,
    document.body,
  );
}
