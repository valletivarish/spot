"use client";

import { WorkFields } from "@/components/WorkFields";
import { dobLabel } from "@/lib/dob";
import type { Field, WorkKind } from "@/lib/work";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Check, Loader2 } from "lucide-react";
import { DEFAULT_CATEGORIES } from "@/lib/config";
import { Skeleton } from "@/components/Skeleton";
import { haptic } from "@/lib/haptics";
import { PhotoEdit } from "@/components/PhotoEdit";
import { Oops, errorOf, useOops } from "../../plans/oops";

const cats = DEFAULT_CATEGORIES as { id: string; label: string }[];
const MAX_INTERESTS = 8;
type Form = { name: string; bio: string; neighborhood: string; interests: string[]; workKind: WorkKind | ""; fields: Field[] };

export default function EditProfile() {
  const router = useRouter();
  const [f, setF] = useState<Form | null>(null);
  const [areas, setAreas] = useState<string[]>([]);
  const [photo, setPhoto] = useState({ url: "", own: false });
  const [born, setBorn] = useState({ dob: "", open: false });
  const [busy, setBusy] = useState(false);
  const [msg, oops] = useOops();

  useEffect(() => {
    fetch("/api/meet/me")
      .then((r) => r.json())
      .then((d) => {
        if (d.error) return;
        setF({ name: d.name ?? "", bio: d.bio ?? "", neighborhood: d.neighborhood ?? "", interests: d.interestIds ?? [], workKind: d.workKind ?? "", fields: d.fields ?? [] });
        setBorn({ dob: d.dob ?? "", open: d.privacy === "public" });
        setAreas(d.areas ?? []);
        setPhoto({ url: d.photo ?? "", own: Boolean(d.hasPhoto) });
      })
      .catch(() => {});
  }, []);

  async function save() {
    if (!f || !f.name.trim()) return;
    setBusy(true);
    try {
      const r = await fetch("/api/meet/me", {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        // only send the area when it is one the server knows, so an unlisted old value doesn't block saving
        body: JSON.stringify({ ...f, neighborhood: areas.includes(f.neighborhood) ? f.neighborhood : undefined }),
      });
      if (r.ok) {
        haptic("success");
        router.back();
        return;
      }
      oops(await errorOf(r, "Couldn't save. Try again."));
    } catch {
      oops("Couldn't save. Try again.");
    }
    setBusy(false);
  }

  const field =
    "w-full rounded-2xl border border-line-strong bg-bg-2 px-4 py-3 text-[15px] text-ink outline-none transition-[border-color,box-shadow] duration-200 placeholder:text-ink-faint focus:border-mint focus:ring-4 focus:ring-mint/15";

  return (
    <div className="px-4 pb-10 pt-3">
      <Oops msg={msg} />
      <button
        onClick={() => router.back()}
        aria-label="Back"
        className="press mb-3 grid size-10 place-items-center rounded-full bg-surface text-ink-soft"
        style={{ boxShadow: "var(--shadow-card)" }}
      >
        <ArrowLeft size={18} />
      </button>
      <h1 className="font-display text-[34px] font-semibold leading-none tracking-tight text-ink">Edit profile</h1>
      <p className="mt-2 text-[14px] text-ink-soft">This is what people see on Friends.</p>

      {!f ? (
        <div role="status" aria-label="Loading profile" className="mt-6 space-y-4">
          <Skeleton className="h-12 w-full rounded-2xl" />
          <Skeleton className="h-24 w-full rounded-2xl" />
          <Skeleton className="h-12 w-full rounded-2xl" />
        </div>
      ) : (
        <div className="mt-6 space-y-5">
          <PhotoEdit photo={photo.url} name={f.name} hasPhoto={photo.own} onChange={(p) => p.profile && setPhoto({ url: p.profile, own: true })} />
          <label className="block">
            <span className="mb-1.5 block text-[13px] font-semibold text-ink-faint">Name</span>
            <input value={f.name} maxLength={40} onChange={(e) => setF({ ...f, name: e.target.value })} className={field} autoComplete="name" />
          </label>

          <label className="block">
            <span className="mb-1.5 flex justify-between text-[13px] font-semibold text-ink-faint">
              About you <span className="tnum font-normal">{f.bio.length}/160</span>
            </span>
            <textarea
              value={f.bio}
              maxLength={160}
              rows={3}
              onChange={(e) => setF({ ...f, bio: e.target.value })}
              placeholder="Weekend runner, always up for chai after"
              className={`${field} resize-none`}
            />
          </label>

          {areas.length > 0 && (
            <label className="block">
              <span className="mb-1.5 block text-[13px] font-semibold text-ink-faint">Neighbourhood</span>
              <select value={f.neighborhood} onChange={(e) => setF({ ...f, neighborhood: e.target.value })} className={field}>
                {!areas.includes(f.neighborhood) && <option value={f.neighborhood}>{f.neighborhood || "Pick one"}</option>}
                {areas.map((a) => (
                  <option key={a} value={a}>
                    {a}
                  </option>
                ))}
              </select>
            </label>
          )}

          {born.dob && (
            <div>
              <p className="mb-1.5 text-[13px] font-semibold text-ink-faint">Date of birth</p>
              <p className="rounded-2xl bg-surface-2 px-4 py-3 text-[15px] text-ink">{dobLabel(born.dob)}<span className="block text-[12.5px] text-ink-soft">{born.open ? "Others see your age and the day and month, because your account is public" : "Others see only your age"}. It can&apos;t be changed.</span></p>
            </div>
          )}

          <div>
            <p className="mb-2 text-[13px] font-semibold text-ink-faint">What you do</p>
            <WorkFields kind={f.workKind} fields={f.fields} onChange={(w) => setF({ ...f, workKind: w.kind, fields: w.fields })} />
          </div>

          <fieldset>
            <legend className="mb-1.5 flex w-full justify-between text-[13px] font-semibold text-ink-faint">
              Into <span className="tnum font-normal">{f.interests.length}/{MAX_INTERESTS}</span>
            </legend>
            <div className="flex flex-wrap gap-2">
              {cats.map((c) => {
                const on = f.interests.includes(c.id);
                const full = !on && f.interests.length >= MAX_INTERESTS;
                return (
                  <button
                    key={c.id}
                    type="button"
                    aria-pressed={on}
                    disabled={full}
                    onClick={() => {
                      haptic("tick");
                      setF({ ...f, interests: on ? f.interests.filter((x) => x !== c.id) : [...f.interests, c.id] });
                    }}
                    className={`press flex items-center gap-1 rounded-full border px-3.5 py-2 text-[13px] font-semibold transition-colors duration-200 disabled:opacity-40 ${
                      on ? "border-mint bg-mint text-white" : "border-line-strong bg-bg-2 text-ink-soft"
                    }`}
                  >
                    {on && <Check size={13} strokeWidth={3} />}
                    {c.label}
                  </button>
                );
              })}
            </div>
          </fieldset>

          <button
            onClick={save}
            disabled={busy || !f.name.trim()}
            className="press mt-2 flex h-[52px] w-full items-center justify-center gap-2 rounded-full bg-mint font-semibold text-white transition-opacity duration-200 disabled:opacity-40"
            style={{ boxShadow: "var(--shadow-mint)" }}
          >
            {busy && <Loader2 size={17} className="animate-spin" />}
            {busy ? "Saving" : "Save"}
          </button>
        </div>
      )}
    </div>
  );
}
