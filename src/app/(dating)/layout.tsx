import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/session";
import { flagsFor } from "@/lib/api";
import { userDTO } from "@/lib/enrich";
import { AppProvider } from "@/components/app/AppContext";
import { LocationProvider } from "@/components/app/LocationContext";
import { DatingTabBar } from "@/components/dating/DatingTabBar";

// The Dating interface shell. Same account + people graph as Friends/Meet, but its
// own space and nav. Chosen at login via the mode switch.
export default async function DatingLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  if (!user) redirect("/onboarding");
  const flags = await flagsFor(user);

  return (
    <AppProvider user={userDTO(user)} flags={flags}>
      <LocationProvider initial={{ area: user.neighborhood, city: user.city }}>
        <div className="flex-1 pb-24">{children}</div>
        <DatingTabBar />
      </LocationProvider>
    </AppProvider>
  );
}
