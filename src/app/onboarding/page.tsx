"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { Loader2, Check } from "lucide-react";
import { DEFAULT_CATEGORIES } from "@/lib/config";

const cats = (DEFAULT_CATEGORIES as { id: string; label: string }[]) ?? [];
const GENDERS = [
  { key: "female", label: "Woman" },
  { key: "male", label: "Man" },
  { key: "nonbinary", label: "Nonbinary" },
];

export default function Onboarding() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [gender, setGender] = useState("");
  const [age, setAge] = useState("");
  const [interests, setInterests] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);

  const toggle = (id: string) =>
    setInterests((cur) => (cur.includes(id) ? cur.filter((x) => x !== id) : cur.length < 8 ? [...cur, id] : cur));

  const valid = name.trim() && interests.length > 0;

  async function finish() {
    if (!valid) return;
    setBusy(true);
    try {
      await fetch("/api/auth/onboard", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ name, gender: gender || "unspecified", age: age ? Number(age) : undefined, interests }),
      });
      router.replace("/");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="relative z-10 min-h-dvh px-6 pb-28 pt-[max(2.5rem,env(safe-area-inset-top))]">
      <motion.h1 initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }} className="font-display text-[2.4rem] font-light leading-tight tracking-tight text-ink">
        Let us set you up.
      </motion.h1>
      <p className="mt-2 text-[15px] text-ink-soft">This shapes who and what you see, in both worlds.</p>

      <div className="mt-7 space-y-6">
        <div>
          <label className="mb-2 block text-[12px] font-bold uppercase tracking-wide text-ink-faint">Your name</label>
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="What should people call you?" maxLength={60}
            className="h-13 w-full rounded-2xl border border-line-strong bg-surface px-4 py-3.5 text-[15px] text-ink outline-none placeholder:text-ink-faint focus:border-rose" />
        </div>

        <div>
          <label className="mb-2 block text-[12px] font-bold uppercase tracking-wide text-ink-faint">You are</label>
          <div className="flex gap-2">
            {GENDERS.map((g) => (
              <button key={g.key} onClick={() => setGender(g.key)}
                className={`press flex-1 rounded-2xl border py-3 text-sm font-bold ${gender === g.key ? "border-rose bg-rose text-white" : "border-line-strong text-ink-soft"}`}>
                {g.label}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="mb-2 block text-[12px] font-bold uppercase tracking-wide text-ink-faint">Age <span className="text-ink-faint">(for dating)</span></label>
          <input inputMode="numeric" value={age} onChange={(e) => setAge(e.target.value.replace(/\D/g, "").slice(0, 2))} placeholder="24"
            className="tnum h-13 w-28 rounded-2xl border border-line-strong bg-surface px-4 py-3.5 text-[15px] text-ink outline-none placeholder:text-ink-faint focus:border-rose" />
        </div>

        <div>
          <label className="mb-2 block text-[12px] font-bold uppercase tracking-wide text-ink-faint">What are you into? <span className="text-ink-faint">({interests.length})</span></label>
          <div className="flex flex-wrap gap-2">
            {cats.map((c) => {
              const on = interests.includes(c.id);
              return (
                <button key={c.id} onClick={() => toggle(c.id)}
                  className={`press rounded-full border px-3.5 py-2 text-[13px] font-semibold ${on ? "border-rose bg-rose-soft text-rose" : "border-line-strong text-ink-soft"}`}>
                  {c.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <div className="fixed inset-x-0 bottom-0 mx-auto max-w-[440px] bg-gradient-to-t from-bg via-bg/95 to-transparent px-6 pb-[max(1rem,env(safe-area-inset-bottom))] pt-4">
        <button onClick={finish} disabled={!valid || busy}
          className="press flex h-14 w-full items-center justify-center gap-2 rounded-2xl bg-rose text-lg font-bold text-white disabled:opacity-40" style={{ boxShadow: "var(--shadow-rose)" }}>
          {busy ? <Loader2 className="animate-spin" size={20} /> : <><Check size={20} /> Enter Spot</>}
        </button>
      </div>
    </main>
  );
}
