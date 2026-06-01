import { ImageResponse } from "next/og";
import { ObjectId } from "mongodb";
import { db } from "@/lib/collections";
import { DEFAULT_CATEGORIES } from "@/lib/config";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function Image(props: { params: Promise<{ id: string }> }) {
  const { id } = await props.params;
  let title = "Join a Spot", venue = "Near you", left = 0, color = "#FF5A3C", emoji = "📍";
  try {
    if (ObjectId.isValid(id)) {
      const cols = await db();
      const a = await cols.activities.findOne({ _id: new ObjectId(id) });
      if (a) {
        const going = (a.rsvps ?? []).filter((r) => r.status === "in").reduce((n, r) => n + 1 + (r.plusOnes ?? 0), 0);
        left = Math.max(0, a.capacity - going);
        title = a.title;
        venue = a.venueName ?? a.neighborhood;
        const cat = DEFAULT_CATEGORIES.find((c) => c.id === a.category);
        if (cat) { color = cat.color; emoji = cat.emoji; }
      }
    }
  } catch { /* fallback */ }

  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", background: `linear-gradient(135deg, ${color}, #1A1714)`, color: "#fff", padding: 72, fontFamily: "sans-serif" }}>
        <div style={{ display: "flex", alignItems: "center", fontSize: 38, fontWeight: 800 }}>📍 Spot</div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ fontSize: 130, lineHeight: 1 }}>{emoji}</div>
          <div style={{ fontSize: 78, fontWeight: 800, lineHeight: 1.05, marginTop: 16 }}>{title}</div>
          <div style={{ fontSize: 38, marginTop: 16, opacity: 0.92 }}>{venue}</div>
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 40, fontWeight: 700 }}>
          <div style={{ display: "flex", background: "rgba(255,255,255,0.22)", padding: "14px 34px", borderRadius: 999 }}>{left > 0 ? `${left} spots left` : "Full"}</div>
          <div style={{ display: "flex", opacity: 0.9 }}>Plans, not posts.</div>
        </div>
      </div>
    ),
    { ...size }
  );
}
