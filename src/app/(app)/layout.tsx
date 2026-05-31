import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/session";
import { flagsFor } from "@/lib/api";
import { userDTO } from "@/lib/enrich";
import { AppProvider } from "@/components/app/AppContext";
import { BottomNav } from "@/components/app/BottomNav";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  if (!user) redirect("/onboarding");
  const flags = await flagsFor(user);

  return (
    <AppProvider user={userDTO(user)} flags={flags}>
      <div className="flex-1 pb-24">{children}</div>
      <BottomNav />
    </AppProvider>
  );
}
