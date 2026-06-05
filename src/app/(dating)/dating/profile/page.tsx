"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import useSWR from "swr";
import { ArrowLeftRight, Loader2, Check } from "lucide-react";
import { fetcher, apiPost, apiSend } from "@/lib/client";
import { useApp } from "@/components/app/AppContext";
import { Avatar } from "@/components/ui/Avatar";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/utils";

const SEEKING = [{ id: "women", label: "Women" }, { id: "men", label: "Men" }, { id: "everyone", label: "Everyone" }] as const;

export default function DatingProfile() {
  const { user } = useApp();
  const router = useRouter();
  const { data } = useSWR<{ datingBio: string; age: number | null; seeking: string }>("/api/me/dating", fetcher);
  const [bio, setBio] = useState("");
  const [age, setAge] = useState<string>("");
  const [seeking, setSeeking] = useState("everyone");
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);
  const [switching, setSwitching] = useState(false);

  useEffect(() => {
    if (data) { setBio(data.datingBio ?? ""); setAge(data.age ? String(data.age) : ""); setSeeking(data.seeking ?? "everyone"); }
  }, [data]);

  async function save() {
    setBusy(true); setSaved(false);
    try {
      await apiSend("/api/me/dating", "PATCH", { datingBio: bio, age: age ? Number(age) : null, seeking });
      setSaved(true); setTimeout(() => setSaved(false), 1800);
    } finally { setBusy(false); }
  }
  async function toFriends() {
    setSwitching(true);
    try { await apiPost("/api/me/mode", { mode: "meet" }); } finally { router.push("/"); }
  }

  const input = "mt-1.5 w-full rounded-2xl border border-line-strong bg-surface px-4 py-3 text-ink outline-none focus:border-rose";

  return (
    <div className="pb-28">
      <header className="px-4 pb-1 pt-4"><h1 className="font-display text-2xl font-extrabold text-ink">Your dating profile</h1></header>

      <div className="flex flex-col items-center px-4 pt-3">
        <Avatar name={user?.name ?? "?"} seed={user?.avatarSeed} size={88} verified={user?.verification !== "none"} />
        <p className="mt-2 font-display text-lg font-extrabold text-ink">{user?.name}</p>
        <p className="text-sm text-ink-soft">{user?.neighborhood}</p>
      </div>

      <div className="space-y-5 px-4 pt-5">
        <div>
          <label className="text-sm font-bold text-ink">About you</label>
          <textarea value={bio} onChange={(e) => setBio(e.target.value)} rows={3} maxLength={300}
            placeholder="A line or two that's actually you. What's your idea of a good Saturday?" className={cn(input, "resize-none")} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="text-sm font-bold text-ink">Age</label>
            <input value={age} onChange={(e) => setAge(e.target.value.replace(/\D/g, "").slice(0, 2))} inputMode="numeric" placeholder="18+" className={input} />
          </div>
        </div>
        <div>
          <label className="text-sm font-bold text-ink">Show me</label>
          <div className="mt-1.5 flex gap-2">
            {SEEKING.map((s) => (
              <button key={s.id} onClick={() => setSeeking(s.id)}
                className={cn("press flex-1 rounded-2xl border px-3 py-2.5 text-sm font-semibold", seeking === s.id ? "border-rose bg-rose/15 text-ink" : "border-line-strong text-ink-soft")}>
                {s.label}
              </button>
            ))}
          </div>
        </div>

        <Button block size="lg" disabled={busy} onClick={save}>
          {busy ? <Loader2 className="animate-spin" size={20} /> : saved ? <><Check size={18} /> Saved</> : "Save profile"}
        </Button>

        <button onClick={toFriends} disabled={switching}
          className="press flex w-full items-center justify-center gap-2 rounded-2xl border border-line-strong px-4 py-3 text-sm font-bold text-ink-soft">
          {switching ? <Loader2 className="animate-spin" size={16} /> : <ArrowLeftRight size={16} />} Switch to Friends mode
        </button>
      </div>
    </div>
  );
}
