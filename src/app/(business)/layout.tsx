import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/session";
import { flagsFor } from "@/lib/api";

// The "Spot for Business" portal shell. Same login as the diner app, but a separate
// space: onboarding, registration, and the owner's account live here. Gated by the
// single biz.profiles flag like the rest of the marketing suite.
export default async function BusinessPortalLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  if (!user) redirect("/onboarding");
  const flags = await flagsFor(user);
  if (!flags["biz.profiles"]) redirect("/");
  return <div className="min-h-dvh bg-paper">{children}</div>;
}
