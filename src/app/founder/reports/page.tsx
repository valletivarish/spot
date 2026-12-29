"use client";

import { useEffect, useState } from "react";
import { ShieldCheck } from "lucide-react";

type Report = { id: string; name: string; photo: string; hasPhoto: boolean; datingPhotos: string[]; reasons: string[]; reporters: number; at: string };

/** People others have reported, with their photos, so a fake one can come down. */
export default function FounderReports() {
  const [list, setList] = useState<Report[] | null>(null);
  const [err, setErr] = useState("");

  useEffect(() => {
    fetch("/api/founder/reports")
      .then(async (r) => (r.ok ? setList((await r.json()).reports) : setErr(r.status === 403 ? "Founder access only." : "Couldn't load reports.")))
      .catch(() => setErr("Couldn't load reports."));
  }, []);

  async function act(userId: string, action: "dismiss" | "remove-photos") {
    if (action === "remove-photos" && !window.confirm("Remove all of this person's photos? This can't be undone.")) return;
    setErr("");
    const r = await fetch("/api/founder/reports", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ userId, action }) }).catch(() => null);
    if (!r?.ok && r?.status !== 409) return setErr("That didn't go through. Try again.");
    // 409: someone else already reviewed it, so it leaves the list too
    setList((cur) => cur?.filter((x) => x.id !== userId) ?? cur);
  }

  return (
    <main className="mx-auto min-h-dvh max-w-[480px] px-4 pb-16 pt-[max(1.25rem,env(safe-area-inset-top))]">
      <h1 className="flex items-center gap-2 font-display text-2xl font-semibold text-ink"><ShieldCheck size={20} className="text-mint-deep" /> Reports</h1>
      <p className="mt-1 text-[13px] text-ink-soft">Most-reported first. Nobody is told who reported them.</p>
      {err && <p role="alert" className="mt-4 text-[14px] font-semibold text-rose">{err}</p>}
      {list?.length === 0 && <p className="mt-10 text-center text-[14px] text-ink-soft">Nothing to review.</p>}
      <div className="mt-5 space-y-3">
        {list?.map((r) => (
          <article key={r.id} className="rounded-3xl border border-line bg-surface p-4">
            <p className="font-display text-[18px] font-semibold text-ink">{r.name}</p>
            <p className="text-[13px] text-ink-soft">{r.reasons.join(", ")} · {r.reporters} {r.reporters === 1 ? "person" : "people"}</p>
            <div className="no-bar mt-3 flex gap-2 overflow-x-auto">
              {[...new Set([r.photo, ...r.datingPhotos])].map((src) => (
                // eslint-disable-next-line @next/next/no-img-element
                <img key={src} src={src} alt="" className="h-36 shrink-0 rounded-2xl object-cover" />
              ))}
            </div>
            <div className="mt-3 flex gap-2">
              <button onClick={() => act(r.id, "dismiss")} className="press h-11 flex-1 rounded-full bg-surface-2 text-[14px] font-semibold text-ink">Looks fine</button>
              <button onClick={() => act(r.id, "remove-photos")} disabled={!r.hasPhoto} className="press h-11 flex-1 rounded-full bg-rose text-[14px] font-semibold text-white disabled:opacity-40">Remove photos</button>
            </div>
          </article>
        ))}
      </div>
    </main>
  );
}
