import type { Metadata } from "next";
import { db } from "@/lib/collections";

export async function generateMetadata(props: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await props.params;
  try {
    const cols = await db();
    const g = await cols.groups.findOne({ slug });
    if (!g) return {};
    const title = `${g.name} · Spot`;
    const description = `${g.neighborhood} · ${g.members?.length ?? 0} members · Join the community on Spot`;
    return { title, description, openGraph: { title, description, type: "website" } };
  } catch {
    return {};
  }
}

export default function GroupLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
