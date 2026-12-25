/** A round table from above: you, and the others as question marks until the reveal gives them faces. */
export function TableRing({ seats, faces = [], size = 200 }: { seats: number; faces?: string[]; size?: number }) {
  const chair = size * 0.24;
  const r = size / 2 - chair / 2;
  return (
    <div className="relative mx-auto" style={{ width: size, height: size }} aria-hidden>
      <div className="absolute rounded-full bg-[#e9b872]" style={{ inset: size * 0.27, boxShadow: "inset 0 0 0 3px rgba(120,70,20,.25), 0 10px 30px rgba(0,0,0,.35)" }} />
      {Array.from({ length: seats }, (_, i) => {
        const a = (i / seats) * 2 * Math.PI + Math.PI / 2; // you sit nearest
        const face = i > 0 ? faces[i - 1] : undefined;
        return (
          <span
            key={i}
            className={`pop-in absolute grid place-items-center overflow-hidden rounded-full font-display font-semibold ${i === 0 ? "bg-mint text-white" : "bg-white/15 text-white"}`}
            style={{ width: chair, height: chair, left: size / 2 + r * Math.cos(a) - chair / 2, top: size / 2 + r * Math.sin(a) - chair / 2, fontSize: i === 0 ? chair * 0.3 : chair * 0.45, animationDelay: `${i * 90}ms` }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {i === 0 ? "You" : face ? <img src={face} alt="" className="size-full object-cover" /> : "?"}
          </span>
        );
      })}
    </div>
  );
}
