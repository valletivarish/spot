import { ImageResponse } from "next/og";
import { db } from "@/lib/collections";
import { DEFAULT_CATEGORIES } from "@/lib/config";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function Image(props: { params: Promise<{ slug: string }> }) {
  const { slug } = await props.params;
  let name = "Join a community", nb = "Near you", members = 0, color = "#0E9E6E", emoji = "👥", days = "";
  try {
    const cols = await db();
    const g = await cols.groups.findOne({ slug });
    if (g) {
      name = g.name; nb = g.neighborhood; members = g.members?.length ?? 0;
      const cat = DEFAULT_CATEGORIES.find((c) => c.id === g.category);
      if (cat) { color = cat.color; emoji = cat.emoji; }
      days = (g.recurringDays ?? []).map((d) => d[0].toUpperCase() + d.slice(1)).join(" · ");
    }
  } catch { /* fallback */ }

  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", background: `linear-gradient(135deg, ${color}, #1A1714)`, color: "#fff", padding: 72, fontFamily: "sans-serif" }}>
        <div style={{ display: "flex", alignItems: "center", fontSize: 38, fontWeight: 800 }}>📍 Spot · Community</div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ fontSize: 130, lineHeight: 1 }}>{emoji}</div>
          <div style={{ fontSize: 76, fontWeight: 800, lineHeight: 1.05, marginTop: 16 }}>{name}</div>
          <div style={{ fontSize: 38, marginTop: 14, opacity: 0.92 }}>{nb}{days ? ` · ${days}` : ""}</div>
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 40, fontWeight: 700 }}>
          <div style={{ display: "flex", background: "rgba(255,255,255,0.22)", padding: "14px 34px", borderRadius: 999 }}>{members} members</div>
          <div style={{ display: "flex", opacity: 0.9 }}>Be a regular.</div>
        </div>
      </div>
    ),
    { ...size }
  );
}
