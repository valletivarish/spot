"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { litWindows, momentAt, plansLine, SKIES, WINDOWS } from "@/lib/cityWindows";
import { LocationPill } from "./LocationPill";

/**
 * Your city's rooftops, at the hour it is now. Every lit window is a real plan near you, so the more people plan,
 * the brighter it gets. The buildings are drawn, not photographed: they stand for any town in India.
 */
export function CityWindows({ hello, plans, failed = false }: { hello: string; /** how many open plans, or null while they load */ plans: number | null; failed?: boolean }) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 5 * 6e4);
    return () => clearInterval(t);
  }, []);
  const moment = momentAt(now);
  const s = SKIES[moment];
  const lit = litWindows(plans ?? 0);
  return (
    <section aria-label="Your city now" data-moment={moment} className="relative mx-4 overflow-hidden rounded-[28px]" style={{ background: `linear-gradient(${s.top}, ${s.low})`, color: s.ink }}>
      <div className="relative z-10 flex items-start justify-between gap-3 p-4 pb-0 pl-5">
        <p className="min-w-0 pt-1 font-display text-[25px] font-semibold leading-[1.12] text-balance max-[359px]:text-[20px]">{hello}</p>
        <LocationPill />
      </div>
      <Link href="/meet/plans?tab=explore" className="press relative z-10 inline-flex min-h-10 items-center px-5 text-[14px] font-semibold">
        {failed ? "See plans" : plans === null ? "Looking around" : plansLine(plans)}
      </Link>
      <svg aria-hidden viewBox="0 0 390 132" preserveAspectRatio="xMidYMax slice" className="-mt-2 block h-[124px] w-full">
        {/* sun or moon */}
        <circle cx={s.orb[0]} cy={s.orb[1]} r={s.orb[2]} fill={s.glow} />
        {moment === "night" && <circle cx={s.orb[0] + 6} cy={s.orb[1] - 4} r={s.orb[2]} fill={s.top} />}
        {moment === "night" && [[40, 12], [96, 30], [150, 8], [212, 26], [262, 10], [30, 44]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="1.3" fill="#fff" opacity="0.8" />)}
        {/* a kite in the day, held from a roof */}
        {moment !== "night" && <g className="sway" style={{ transformOrigin: "118px 72px" }}><path d="M118 72 Q104 44 128 20" fill="none" stroke={s.far} strokeWidth="1" /><path d="M128 8 l9 11 -9 13 -9 -13z" fill="#dc2a54" /></g>}
        {/* the row behind */}
        <path d="M0 132V74h36V60h44v22h30V66h52v18h30V56h46v24h34V64h48v14h32V58h38v74z" fill={s.far} />
        {/* the row in front: tanks, a dish, washing on a line */}
        <path d="M0 132V88h64v44zM72 132V72h70v60zM150 132V92h62v40zM220 132V78h72v54zM300 132V86h90v46z" fill={s.near} />
        <path d="M84 72v-9h2v-9h18v9h2v9zM318 86v-8h2v-9h20v9h2v8zM24 88V77h1v11zM238 78v-8h1.5v8z" fill={s.near} />
        <path d="M232 64a8 8 0 0 0 14 7z" fill={s.near} />
        <path d="M158 92V80M204 92V80M158 81Q181 87 204 81" fill="none" stroke={s.near} strokeWidth="1.5" />
        <path d="M166 83h8v8h-8zM179 84h10v6h-10zM193 83h5v9h-5z" fill={s.cloth} />
        {WINDOWS.map(([x, y], i) => (
          <rect key={i} x={x} y={y} width="9" height="11" rx="1.5" fill={lit.has(i) ? "#ffd368" : s.dark} className={lit.has(i) ? "window-on" : undefined} style={lit.has(i) ? { animationDelay: `${(i % 9) * 90}ms` } : undefined} />
        ))}
      </svg>
    </section>
  );
}
