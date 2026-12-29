// One city block, drawn twice on the chooser: standing in daylight for Friends, and flipped
// at the street line into its own night reflection for Dating. Day windows show plans,
// lit night windows show people. Heights are measured up from the street.

const H = 236; // drawing height; the street is at H by day and at 0 by night

type Box = { x: number; w: number; h: number };
type Shot = { src: string; x: number; up: number; w: number; h: number; arch?: boolean };

const BACK: Box[] = [
  { x: -150, w: 70, h: 150 }, { x: -40, w: 60, h: 172 }, { x: 60, w: 40, h: 150 }, { x: 160, w: 62, h: 168 },
  { x: 222, w: 44, h: 140 }, { x: 306, w: 50, h: 186 }, { x: 384, w: 60, h: 160 }, { x: 470, w: 80, h: 130 },
];

// the outer ones only show when the screen is wider or shorter than the drawing
const FRONT: (Box & { day: string; night: string })[] = [
  { x: -190, w: 100, h: 104, day: "#a9d6bd", night: "#2b171b" },
  { x: -92, w: 86, h: 150, day: "#e9efe4", night: "#351a21" },
  { x: -6, w: 92, h: 128, day: "#f2c078", night: "#3f1c26" },
  { x: 86, w: 70, h: 184, day: "#0f8f52", night: "#2a1519" },
  { x: 156, w: 98, h: 112, day: "#fbfdf9", night: "#4b1e2b" },
  { x: 254, w: 72, h: 152, day: "#86c9a4", night: "#321920" },
  { x: 326, w: 72, h: 124, day: "#ef9a72", night: "#3c1b25" },
  { x: 398, w: 90, h: 168, day: "#cfe6d6", night: "#2b171b" },
  { x: 488, w: 100, h: 110, day: "#f2c078", night: "#351a21" },
];

const DAY: Shot[] = [
  { src: "covers/cafe-1", x: 6, up: 58, w: 68, h: 54 },
  { src: "covers/music-jam", x: 97, up: 112, w: 48, h: 54 },
  { src: "covers/box-cricket", x: 166, up: 40, w: 78, h: 58 },
  { src: "covers/weekend-plan", x: 264, up: 76, w: 52, h: 62, arch: true },
  { src: "covers/study", x: 336, up: 60, w: 52, h: 50 },
];
const NIGHT: Shot[] = [
  { src: "people/f05", x: 22, up: 58, w: 46, h: 54 },
  { src: "people/m18", x: 97, up: 112, w: 48, h: 54 },
  { src: "people/f02", x: 164, up: 36, w: 39, h: 62 },
  { src: "people/m23", x: 207, up: 36, w: 39, h: 62 },
  { src: "people/f07", x: 264, up: 76, w: 52, h: 62, arch: true },
  { src: "people/m10", x: 336, up: 60, w: 48, h: 50 },
];

/** Small panes fill a building wherever no photo window is. */
function panes(b: Box, shots: Shot[]) {
  const cols = Math.floor((b.w - 12) / 18);
  const pad = (b.w - (cols * 18 - 8)) / 2;
  const out: { x: number; up: number; lit: boolean }[] = [];
  for (let up = 14; up + 24 < b.h; up += 22)
    for (let c = 0; c < cols; c++) {
      const x = b.x + pad + c * 18;
      if (shots.some((s) => x + 10 > s.x - 5 && x < s.x + s.w + 5 && up + 13 > s.up - 5 && up < s.up + s.h + 5)) continue;
      out.push({ x, up, lit: (Math.round(x) * 7 + up * 13) % 5 < 2 });
    }
  return out;
}

export function CityBlock({ night = false, className }: { night?: boolean; className?: string }) {
  const id = night ? "n" : "d";
  const shots = night ? NIGHT : DAY;
  const y = (up: number, h: number) => (night ? up : H - up - h); // photos stay upright on both sides
  return (
    <svg viewBox={`0 0 390 ${H}`} preserveAspectRatio={night ? "xMidYMin meet" : "xMidYMax meet"} aria-hidden className={`overflow-visible ${className ?? ""}`}>
      {/* everything but the photos is drawn once and mirrored for the night */}
      <g transform={night ? undefined : `translate(0 ${H}) scale(1 -1)`}>
        {night ? (
          // the sun's reflection is the moon
          <g fill="#ffe3c2">
            <mask id="moon"><rect x="180" y="160" width="90" height="90" fill="#fff" /><circle cx="242" cy="208" r="22" fill="#000" /></mask>
            <circle cx="226" cy="202" r="25" mask="url(#moon)" />
            {[[30, 176, 1.4], [62, 206, 1], [170, 214, 1.5], [286, 206, 1.1], [352, 190, 1.5], [372, 224, 1], [-60, 200, 1.4], [440, 210, 1.3]].map(([cx, cy, r]) => <circle key={cx} cx={cx} cy={cy} r={r} opacity="0.8" />)}
          </g>
        ) : (
          <circle cx="226" cy="170" r="38" fill="#ffc45e" />
        )}
        <g fill={night ? "#1f1114" : "#b8dfca"}>
          {BACK.map((b) => <rect key={b.x} x={b.x} y="0" width={b.w} height={b.h} />)}
        </g>
        {FRONT.map((b, i) => (
          <g key={b.x} className="city-rise" style={{ animationDelay: `${60 + Math.abs(i - 4) * 55}ms` }}>
            <rect x={b.x} y="0" width={b.w + 0.5} height={b.h} fill={night ? b.night : b.day} />
            <rect x={b.x - 2} y={b.h - 5} width={b.w + 4} height="5" fill={night ? "#58303a" : "#17402c"} opacity={night ? 1 : 0.85} />
            {panes(b, shots).map((p) => (
              <rect key={`${p.x}-${p.up}`} x={p.x} y={p.up} width="10" height="13" rx="1.5" fill={night ? (p.lit ? "#ffb566" : "#ffffff") : "#17402c"} opacity={night ? (p.lit ? 0.92 : 0.07) : 0.2} />
            ))}
          </g>
        ))}
        {/* rooftops: water tank, dome, dish */}
        <g className="city-rise" style={{ animationDelay: "220ms" }} fill={night ? "#58303a" : "#17402c"} stroke={night ? "#58303a" : "#17402c"} strokeWidth="2">
          <path d="M100 184v9M118 184v9M97 193h24v17q-12 5-24 0z" strokeLinejoin="round" />
          <path d="M142 184v22" fill="none" />
          <path d="M266 152q0 24 24 26q24-2 24-26zM290 178v10" />
          <path d="M352 124v10M343 142q3-10 18-5z" strokeLinejoin="round" />
          <path d="M20 128v24M58 128v24M20 148q19-8 38 0" fill="none" />
        </g>
        {/* washing on the line */}
        <g className="city-rise" style={{ animationDelay: "220ms" }} fill={night ? "#7a3245" : "#ffffff"}>
          <path d="M26 146l8-2v-11h-8zM37 144h7v-9h-7zM47 144l7 2v-13h-7z" />
        </g>
      </g>

      {shots.map((s, i) => {
        const top = y(s.up, s.h);
        const r = s.arch ? s.w / 2 : 3;
        const d = `M${s.x} ${top + s.h}V${top + r}q0-${r} ${r}-${r}h${s.w - 2 * r}q${r} 0 ${r} ${r}V${top + s.h}z`;
        return (
          <g key={s.src} className="city-window" style={{ animationDelay: `${480 + i * 70}ms` }}>
            <clipPath id={`${id}${i}`}><path d={d} /></clipPath>
            {night && <path d={d} fill="none" stroke="#ff9d4d" strokeWidth="9" opacity="0.16" />}
            <image href={`/img/${s.src}-s.webp`} x={s.x} y={top} width={s.w} height={s.h} preserveAspectRatio="xMidYMid slice" clipPath={`url(#${id}${i})`} />
            <path d={d} fill="none" stroke={night ? "#ffb566" : "#ffffff"} strokeWidth="2.5" />
            <path d={`M${s.x - 4} ${top + s.h + 2}h${s.w + 8}`} stroke={night ? "#ffb566" : "#17402c"} strokeWidth="3" strokeLinecap="round" />
          </g>
        );
      })}
      {night && (
        <g className="city-window" style={{ animationDelay: "980ms" }}>
          <circle cx="205" cy="82" r="11" fill="#dc2a54" stroke="#4b1e2b" strokeWidth="2.5" />
          <path transform="translate(198.4 75.8) scale(.55)" fill="#fff" d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z" />
        </g>
      )}
      {!night && (
        // someone's flying a kite off the roof
        <g className="city-kite">
          <path d="M66 108Q58 62 36 44" fill="none" stroke="#17402c" strokeWidth="0.8" />
          <path d="M36 26l11 14-11 14-11-14z" fill="#dc2a54" />
          <path d="M36 54l-4 8h8z" fill="#dc2a54" />
        </g>
      )}
    </svg>
  );
}
