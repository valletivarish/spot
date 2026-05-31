import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/session";

export default async function FounderLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  if (!user) redirect("/onboarding");
  if (!user.roles?.includes("founder")) redirect("/");
  return <div className="min-h-dvh pb-12">{children}</div>;
}
